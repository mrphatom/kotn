/**
 * Self-contained browser runtime instrumentation injected BEFORE any page JS executes.
 *
 * Upgraded v3.1 Heavy-WebGL + Three.js/R3F + Bundled-Motion Engine:
 *  - Forces `preserveDrawingBuffer: true` on WebGL/WebGL2 contexts so live canvas PNG grabs work 100%.
 *  - Intercepts WeakMap.prototype.set to capture live React Three Fiber / Three.js Scene & Camera
 *    instances EVEN inside 100% minified ES production bundles (no `window.THREE` required!).
 *  - Tracks GPU driver telemetry: FBO post-processing passes (`bindFramebuffer`), instanced draws
 *    (`drawArraysInstanced`/`drawElementsInstanced`), GPU texture dimensions (`texImage2D`),
 *    vertex/index buffer uploads (`bufferData`), active vs dead & custom vs boilerplate GLSL shaders,
 *    and live runtime uniforms.
 *  - Exports live Three.js mesh geometry + PBR materials to valid glTF 2.0 JSON (`__SITECRAFT_EXPORT_GLTF__`).
 *  - Exposes live rAF timing sampler (`__SITECRAFT_SAMPLE_RAF__`) to measure exact animation curves
 *    while scrolling or interacting.
 */
export function getBrowserInitScript(): string {
  return `(() => {
    if (window.__SITECRAFT_HOOKED__) return;
    window.__SITECRAFT_HOOKED__ = true;

    const store = {
      webgl: {
        contexts: [],
        shaders: new Map(),
        programs: new Map(),
        activeProgramIds: new Set(),
        uniforms: new Map(),
        nextShaderId: 1,
        nextProgramId: 1,
      },
      r3fRoots: [],
      threeScenes: new Set(),
      threeCameras: new Set(),
      gsapCalls: [],
      listeners: new Map(),
      waapi: [],
    };
    window.__SITECRAFT__ = store;

    // 0. Map.prototype.set + WeakMap.prototype.set traps -> captures R3F v8/v9 roots (Map) & vanilla Three.js scenes (WeakMap) even in 100% minified ES bundles!
    const inspectPair = (key, val) => {
      try {
        if (val && typeof val === 'object') {
          if (val.store && typeof val.store.getState === 'function' && key instanceof HTMLCanvasElement) {
            if (store.r3fRoots.length < 24 && !store.r3fRoots.some((r) => r.canvas === key)) {
              store.r3fRoots.push({ canvas: key, store: val.store });
            }
          } else if (val.isScene === true && store.threeScenes.size < 16) {
            store.threeScenes.add(val);
          } else if (val.isCamera === true && store.threeCameras.size < 16) {
            store.threeCameras.add(val);
          }
        }
        if (key && typeof key === 'object') {
          if (key.isScene === true && store.threeScenes.size < 16) {
            store.threeScenes.add(key);
          } else if (key.isCamera === true && store.threeCameras.size < 16) {
            store.threeCameras.add(key);
          }
        }
      } catch {}
    };

    const origWeakMapSet = WeakMap.prototype.set;
    WeakMap.prototype.set = function(key, val) {
      inspectPair(key, val);
      return origWeakMapSet.call(this, key, val);
    };

    const origMapSet = Map.prototype.set;
    Map.prototype.set = function(key, val) {
      inspectPair(key, val);
      return origMapSet.call(this, key, val);
    };

    const describeEl = (el) => {
      if (!el || !el.tagName) return String(el);
      const id = el.id ? '#' + el.id : '';
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.')
        : '';
      return el.tagName.toLowerCase() + id + cls;
    };

    const serializeTargets = (t) => {
      if (typeof t === 'string') return t;
      if (Array.isArray(t)) return t.slice(0, 4).map(describeEl).join(', ');
      return describeEl(t);
    };

    const sanitizeVars = (v) => {
      if (!v || typeof v !== 'object') return {};
      const out = {};
      for (const k of Object.keys(v)) {
        const val = v[k];
        if (k === 'scrollTrigger' && val && typeof val === 'object') {
          out.scrollTrigger = {
            trigger: serializeTargets(val.trigger),
            start: val.start,
            end: val.end,
            scrub: val.scrub,
            pin: Boolean(val.pin),
          };
        } else if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
          out[k] = val;
        } else if (k === 'stagger' && typeof val === 'object') {
          out[k] = val;
        }
      }
      return out;
    };

    const isLikelyCustomShader = (src) => {
      if (!src) return false;
      const hasThreeBuiltIn = /#define STANDARD|#define PHYSICAL|#define LAMBERT|#define PHONG/.test(src);
      const hasCustomUniforms = /uniform\\s+(float|vec[234]|sampler2D)\\s+u[A-Z_]|u_time|uTime|uMouse|u_mouse|uProgress|uResolution|fbm|snoise|cnoise|vSurfaceWorld/.test(src);
      if (hasCustomUniforms) return true;
      return !hasThreeBuiltIn;
    };

    // 1. WebGL / WebGL2 Deep GPU Pipeline Interception
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, attrs) {
      let nextAttrs = attrs;
      if (type && /webgl/i.test(type)) {
        nextAttrs = Object.assign({}, attrs || {}, { preserveDrawingBuffer: true });
      }
      const ctx = origGetContext.call(this, type, nextAttrs);
      if (!ctx || !type || !/webgl/i.test(type) || ctx.__scWrapped) return ctx;
      ctx.__scWrapped = true;

      const ctxInfo = {
        type,
        canvas: this,
        drawCalls: 0,
        instancedDrawCalls: 0,
        maxInstanceCount: 0,
        fboPassCount: 0,
        uploadedBufferBytes: 0,
        textures: [],
        programsLinked: 0,
        activeProgramIds: new Set(),
      };
      store.webgl.contexts.push(ctxInfo);

      const shaderMap = new WeakMap();
      const programMap = new WeakMap();
      const uniformLocMap = new WeakMap();
      let currentProgramId = 0;

      const wrap = (name, fn) => {
        const orig = ctx[name];
        if (typeof orig !== 'function') return;
        ctx[name] = function(...args) {
          try { fn(orig, this, args); } catch {}
          return orig.apply(this, args);
        };
      };

      const origCreateShader = ctx.createShader.bind(ctx);
      ctx.createShader = function(shaderType) {
        const s = origCreateShader(shaderType);
        if (s) {
          const id = store.webgl.nextShaderId++;
          const typeName = shaderType === 0x8B31 ? 'VERTEX_SHADER' : 'FRAGMENT_SHADER';
          shaderMap.set(s, id);
          store.webgl.shaders.set(id, {
            id,
            type: typeName,
            source: '',
            usedInActiveProgram: false,
            isCustomShader: false,
            canvasSize: (ctxInfo.canvas.width || 0) + 'x' + (ctxInfo.canvas.height || 0),
            lineCount: 0,
          });
        }
        return s;
      };

      wrap('shaderSource', (_orig, _self, [shader, src]) => {
        const id = shaderMap.get(shader);
        if (id && store.webgl.shaders.has(id)) {
          const text = String(src);
          const entry = store.webgl.shaders.get(id);
          entry.source = text;
          entry.lineCount = text.split('\\n').length;
          entry.isCustomShader = isLikelyCustomShader(text);
        }
      });

      const origCreateProgram = ctx.createProgram.bind(ctx);
      ctx.createProgram = function() {
        const p = origCreateProgram();
        if (p) {
          const id = store.webgl.nextProgramId++;
          programMap.set(p, id);
          store.webgl.programs.set(id, { id, shaderIds: [], linked: false });
        }
        return p;
      };

      wrap('attachShader', (_orig, _self, [prog, shader]) => {
        const pid = programMap.get(prog);
        const sid = shaderMap.get(shader);
        if (pid && sid && store.webgl.programs.has(pid)) {
          store.webgl.programs.get(pid).shaderIds.push(sid);
        }
      });

      wrap('linkProgram', (_orig, _self, [prog]) => {
        const pid = programMap.get(prog);
        if (pid && store.webgl.programs.has(pid)) {
          store.webgl.programs.get(pid).linked = true;
          ctxInfo.programsLinked++;
        }
      });

      wrap('useProgram', (_orig, _self, [prog]) => {
        currentProgramId = prog ? (programMap.get(prog) || 0) : 0;
      });

      wrap('bindFramebuffer', (_orig, _self, [_target, fb]) => {
        if (fb) ctxInfo.fboPassCount++;
      });

      wrap('bufferData', (_orig, _self, [_target, dataOrSize]) => {
        if (typeof dataOrSize === 'number') ctxInfo.uploadedBufferBytes += dataOrSize;
        else if (dataOrSize && typeof dataOrSize.byteLength === 'number') ctxInfo.uploadedBufferBytes += dataOrSize.byteLength;
      });

      wrap('texImage2D', (_orig, _self, args) => {
        if (ctxInfo.textures.length >= 40) return;
        let w = 0, h = 0;
        if (args.length >= 9 && typeof args[3] === 'number' && typeof args[4] === 'number') {
          w = args[3]; h = args[4];
        } else if (args.length >= 6 && args[5]) {
          w = args[5].naturalWidth || args[5].videoWidth || args[5].width || 0;
          h = args[5].naturalHeight || args[5].videoHeight || args[5].height || 0;
        }
        if (w > 1 && h > 1) {
          ctxInfo.textures.push({ width: w, height: h, internalFormat: args[2] });
        }
      });

      const origGetUniformLocation = ctx.getUniformLocation.bind(ctx);
      ctx.getUniformLocation = function(prog, name) {
        const loc = origGetUniformLocation(prog, name);
        if (loc) {
          const pid = programMap.get(prog) || 0;
          uniformLocMap.set(loc, { programId: pid, name: String(name) });
        }
        return loc;
      };

      for (const setter of [
        'uniform1f', 'uniform2f', 'uniform3f', 'uniform4f',
        'uniform1i', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv',
        'uniformMatrix4fv'
      ]) {
        wrap(setter, (_orig, _self, [loc, ...rest]) => {
          const meta = loc && uniformLocMap.get(loc);
          if (!meta) return;
          const key = meta.programId + ':' + meta.name;
          if (store.webgl.uniforms.size < 450 || store.webgl.uniforms.has(key)) {
            let sample = rest[0];
            if (sample && typeof sample === 'object' && typeof sample.length === 'number') {
              sample = Array.from(sample).slice(0, 4).map((n) => Number(Number(n).toFixed(3)));
            } else if (rest.length > 1) {
              sample = rest.slice(0, 4).map((n) => (typeof n === 'number' ? Number(n.toFixed(3)) : n));
            } else if (typeof sample === 'number') {
              sample = Number(sample.toFixed(3));
            }
            store.webgl.uniforms.set(key, {
              programId: meta.programId,
              name: meta.name,
              setter,
              sampleValue: sample,
            });
          }
        });
      }

      const markDraw = (isInstanced, instanceCount) => {
        ctxInfo.drawCalls++;
        if (isInstanced) {
          ctxInfo.instancedDrawCalls++;
          if (typeof instanceCount === 'number' && instanceCount > ctxInfo.maxInstanceCount) {
            ctxInfo.maxInstanceCount = instanceCount;
          }
        }
        if (currentProgramId) {
          ctxInfo.activeProgramIds.add(currentProgramId);
          store.webgl.activeProgramIds.add(currentProgramId);
          const prog = store.webgl.programs.get(currentProgramId);
          if (prog) {
            for (const sid of prog.shaderIds) {
              const sh = store.webgl.shaders.get(sid);
              if (sh) sh.usedInActiveProgram = true;
            }
          }
        }
      };

      wrap('drawArrays', () => markDraw(false, 0));
      wrap('drawElements', () => markDraw(false, 0));
      wrap('drawArraysInstanced', (_o, _s, args) => markDraw(true, args[3]));
      wrap('drawElementsInstanced', (_o, _s, args) => markDraw(true, args[4]));

      return ctx;
    };

    // 2. GSAP Global Trap
    const wrapGsap = (g) => {
      if (!g || g.__scWrapped) return g;
      g.__scWrapped = true;
      for (const m of ['to', 'from', 'fromTo', 'set']) {
        const orig = g[m];
        if (typeof orig === 'function') {
          g[m] = function(targets, vars, vars2) {
            if (store.gsapCalls.length < 250) {
              store.gsapCalls.push({
                method: 'gsap.' + m,
                targets: serializeTargets(targets),
                vars: sanitizeVars(m === 'fromTo' ? vars2 : vars),
              });
            }
            return orig.apply(this, arguments);
          };
        }
      }
      return g;
    };

    let _gsapVal;
    try {
      Object.defineProperty(window, 'gsap', {
        configurable: true,
        get() { return _gsapVal; },
        set(v) { _gsapVal = wrapGsap(v); },
      });
    } catch {}

    // 3. Event Listeners Registry
    const origAdd = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function(type, fn, opts) {
      if (['scroll', 'wheel', 'mousemove', 'pointermove', 'touchmove', 'resize', 'click', 'keydown'].includes(type)) {
        const target = this === window ? 'window' : this === document ? 'document' : describeEl(this);
        const key = type + '|' + target;
        if (store.listeners.size < 250 || store.listeners.has(key)) {
          const prev = store.listeners.get(key) || { type, target, count: 0 };
          prev.count++;
          store.listeners.set(key, prev);
        }
      }
      return origAdd.call(this, type, fn, opts);
    };

    // 4. WAAPI Element.animate
    const origAnimate = Element.prototype.animate;
    if (typeof origAnimate === 'function') {
      Element.prototype.animate = function(keyframes, options) {
        if (store.waapi.length < 120) {
          store.waapi.push({
            target: describeEl(this),
            options: typeof options === 'number' ? { duration: options } : options,
          });
        }
        return origAnimate.apply(this, arguments);
      };
    }

    // 5. Three.js / R3F Deep Scene Graph Inspector (powered by WeakMap trap + Fiber fallback!)
    const collectAllLiveScenes = () => {
      const pairs = [];
      const seen = new Set();
      for (const r of store.r3fRoots) {
        try {
          const st = r.store.getState();
          if (st && st.scene && !seen.has(st.scene)) {
            seen.add(st.scene);
            pairs.push({
              scene: st.scene,
              camera: st.camera || null,
              canvasSize: (r.canvas?.width || 0) + 'x' + (r.canvas?.height || 0),
            });
          }
        } catch {}
      }
      for (const sc of store.threeScenes) {
        if (!seen.has(sc)) {
          seen.add(sc);
          pairs.push({
            scene: sc,
            camera: Array.from(store.threeCameras)[0] || null,
            canvasSize: 'unknown',
          });
        }
      }
      return pairs;
    };

    window.__SITECRAFT_INSPECT_SCENES__ = (maxMeshes = 60) => {
      const pairs = collectAllLiveScenes();
      const results = [];
      for (const { scene, camera, canvasSize } of pairs) {
        const lights = [];
        const meshes = [];
        let totalTriangles = 0;

        scene.traverse((obj) => {
          if (obj.isLight) {
            lights.push({
              type: obj.type,
              intensity: obj.intensity,
              color: obj.color?.getHexString ? '#' + obj.color.getHexString() : undefined,
              position: obj.position ? [Number(obj.position.x.toFixed(2)), Number(obj.position.y.toFixed(2)), Number(obj.position.z.toFixed(2))] : undefined,
            });
          } else if (obj.isMesh && meshes.length < maxMeshes) {
            const posAttr = obj.geometry?.attributes?.position;
            const verts = posAttr ? posAttr.count : 0;
            const idx = obj.geometry?.index;
            const tris = idx ? Math.round(idx.count / 3) : Math.round(verts / 3);
            totalTriangles += tris;

            const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
            const materialDetails = mat ? {
              type: mat.type,
              color: mat.color?.getHexString ? '#' + mat.color.getHexString() : undefined,
              roughness: typeof mat.roughness === 'number' ? Number(mat.roughness.toFixed(3)) : undefined,
              metalness: typeof mat.metalness === 'number' ? Number(mat.metalness.toFixed(3)) : undefined,
              clearcoat: typeof mat.clearcoat === 'number' ? Number(mat.clearcoat.toFixed(3)) : undefined,
              hasMap: Boolean(mat.map),
              hasNormalMap: Boolean(mat.normalMap),
              hasRoughnessMap: Boolean(mat.roughnessMap),
              uniformKeys: mat.uniforms ? Object.keys(mat.uniforms).slice(0, 20) : undefined,
            } : undefined;

            meshes.push({
              name: obj.name || '(unnamed)',
              type: obj.type,
              geometry: obj.geometry?.type || 'unknown',
              material: mat?.type || 'unknown',
              materialDetails,
              vertices: verts,
              triangles: tris,
              position: obj.position ? [Number(obj.position.x.toFixed(2)), Number(obj.position.y.toFixed(2)), Number(obj.position.z.toFixed(2))] : undefined,
              scale: obj.scale ? [Number(obj.scale.x.toFixed(2)), Number(obj.scale.y.toFixed(2)), Number(obj.scale.z.toFixed(2))] : undefined,
              childrenCount: obj.children?.length || 0,
            });
          }
        });

        results.push({
          canvasSize,
          hasEnvironment: Boolean(scene.environment),
          background: scene.background?.getHexString ? '#' + scene.background.getHexString() : (scene.background ? String(scene.background.type || 'texture') : null),
          camera: camera ? {
            type: camera.type,
            fov: camera.fov,
            near: camera.near,
            far: camera.far,
            position: camera.position
              ? [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))]
              : undefined,
          } : undefined,
          lights,
          meshes,
          totalMeshes: meshes.length,
          totalTriangles,
        });
      }
      return results;
    };

    // 6. Live glTF 2.0 Geometry + PBR Material Extractor (exports up to 24 meshes across ALL live Three.js scenes with world matrices + UVs)
    window.__SITECRAFT_EXPORT_GLTF__ = () => {
      const pairs = collectAllLiveScenes();
      if (pairs.length === 0) return null;
      const meshes = [];
      const seenMeshes = new Set();
      for (const { scene } of pairs) {
        try {
          scene.updateMatrixWorld?.(true);
          scene.traverse((obj) => {
            if (obj.isMesh && obj.geometry?.attributes?.position && !seenMeshes.has(obj) && meshes.length < 24) {
              seenMeshes.add(obj);
              meshes.push(obj);
            }
          });
        } catch {}
      }
      if (meshes.length === 0) return null;

      const chunks = [];
      const bufferViews = [];
      const accessors = [];
      const gltfMeshes = [];
      const gltfNodes = [];
      const gltfMaterials = [];
      let byteOffset = 0;

      const appendTypedArray = (arr, target, type, componentType, calcMinMax) => {
        const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
        const pad = (4 - (byteOffset % 4)) % 4;
        if (pad) { chunks.push(new Uint8Array(pad)); byteOffset += pad; }
        const bvIdx = bufferViews.length;
        bufferViews.push({ buffer: 0, byteOffset, byteLength: bytes.byteLength, ...(target ? { target } : {}) });
        chunks.push(bytes);
        byteOffset += bytes.byteLength;

        const acc = { bufferView: bvIdx, componentType, count: type === 'VEC3' ? arr.length / 3 : type === 'VEC2' ? arr.length / 2 : arr.length, type };
        if (calcMinMax && type === 'VEC3') {
          const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
          for (let i = 0; i < arr.length; i += 3) {
            if (arr[i] < min[0]) min[0] = arr[i]; if (arr[i] > max[0]) max[0] = arr[i];
            if (arr[i+1] < min[1]) min[1] = arr[i+1]; if (arr[i+1] > max[1]) max[1] = arr[i+1];
            if (arr[i+2] < min[2]) min[2] = arr[i+2]; if (arr[i+2] > max[2]) max[2] = arr[i+2];
          }
          acc.min = min; acc.max = max;
        }
        const accIdx = accessors.length;
        accessors.push(acc);
        return accIdx;
      };

      for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
        const obj = meshes[mIdx];
        const pos = obj.geometry.attributes.position;
        if (!pos || pos.count > 100000) continue;
        const posArr = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          posArr[i*3] = pos.getX(i); posArr[i*3+1] = pos.getY(i); posArr[i*3+2] = pos.getZ(i);
        }
        const posAcc = appendTypedArray(posArr, 34962, 'VEC3', 5126, true);
        const attributes = { POSITION: posAcc };

        const norm = obj.geometry.attributes.normal;
        if (norm && norm.count === pos.count) {
          const nArr = new Float32Array(norm.count * 3);
          for (let i = 0; i < norm.count; i++) {
            nArr[i*3] = norm.getX(i); nArr[i*3+1] = norm.getY(i); nArr[i*3+2] = norm.getZ(i);
          }
          attributes.NORMAL = appendTypedArray(nArr, 34962, 'VEC3', 5126, false);
        }

        const uv = obj.geometry.attributes.uv;
        if (uv && uv.count === pos.count) {
          const uvArr = new Float32Array(uv.count * 2);
          for (let i = 0; i < uv.count; i++) {
            uvArr[i*2] = uv.getX(i); uvArr[i*2+1] = uv.getY(i);
          }
          attributes.TEXCOORD_0 = appendTypedArray(uvArr, 34962, 'VEC2', 5126, false);
        }

        let indicesAcc;
        const idx = obj.geometry.index;
        if (idx && idx.count > 0) {
          const iArr = new Uint32Array(idx.count);
          for (let i = 0; i < idx.count; i++) iArr[i] = idx.getX(i);
          indicesAcc = appendTypedArray(iArr, 34963, 'SCALAR', 5125, false);
        }

        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const matIdx = gltfMaterials.length;
        gltfMaterials.push({
          name: mat?.name || mat?.type || 'Material_' + matIdx,
          pbrMetallicRoughness: {
            baseColorFactor: mat?.color ? [mat.color.r, mat.color.g, mat.color.b, typeof mat?.opacity === 'number' ? mat.opacity : 1] : [0.8, 0.8, 0.8, 1],
            metallicFactor: typeof mat?.metalness === 'number' ? mat.metalness : 0.1,
            roughnessFactor: typeof mat?.roughness === 'number' ? mat.roughness : 0.5,
          },
        });

        const meshIdx = gltfMeshes.length;
        gltfMeshes.push({
          name: obj.name || 'Mesh_' + meshIdx,
          primitives: [{ attributes, ...(indicesAcc !== undefined ? { indices: indicesAcc } : {}), material: matIdx }],
        });

        obj.updateWorldMatrix?.(true, false);
        const wm = obj.matrixWorld?.elements;
        const hasValidMatrix = wm && wm.length === 16 && wm.every((n) => Number.isFinite(n));
        gltfNodes.push(
          hasValidMatrix
            ? { name: obj.name || 'Node_' + meshIdx, mesh: meshIdx, matrix: Array.from(wm) }
            : {
                name: obj.name || 'Node_' + meshIdx,
                mesh: meshIdx,
                translation: obj.position ? [obj.position.x, obj.position.y, obj.position.z] : [0, 0, 0],
                rotation: obj.quaternion ? [obj.quaternion.x, obj.quaternion.y, obj.quaternion.z, obj.quaternion.w] : [0, 0, 0, 1],
                scale: obj.scale ? [obj.scale.x, obj.scale.y, obj.scale.z] : [1, 1, 1],
              }
        );
      }

      if (gltfMeshes.length === 0) return null;
      const bin = new Uint8Array(byteOffset);
      let off = 0;
      for (const c of chunks) { bin.set(c, off); off += c.byteLength; }

      let b64 = '';
      const step = 0x8000;
      for (let i = 0; i < bin.length; i += step) {
        b64 += String.fromCharCode.apply(null, Array.from(bin.subarray(i, i + step)));
      }
      const gltf = {
        asset: { version: '2.0', generator: 'SiteCraft v4.2 Live WebGL Extractor' },
        scene: 0,
        scenes: [{ nodes: gltfNodes.map((_, i) => i) }],
        nodes: gltfNodes,
        meshes: gltfMeshes,
        materials: gltfMaterials,
        bufferViews,
        accessors,
        buffers: [{ uri: 'scene.bin', byteLength: byteOffset }],
      };
      return { gltf, binBase64: btoa(b64), meshCount: gltfMeshes.length, byteLength: byteOffset };
    };

    // 7. Live 60fps rAF Motion Timing Sampler
    window.__SITECRAFT_SAMPLE_RAF__ = (durationMs = 1100) => {
      return new Promise((resolve) => {
        const targets = Array.from(
          document.querySelectorAll('[style*="transform"], [style*="opacity"], section, h1, h2, nav, canvas, [class*="ring"], [class*="bar"]')
        ).slice(0, 60);
        const start = performance.now();
        let frameCount = 0;
        const tracks = targets.map((el) => ({
          selector: describeEl(el),
          el,
          samples: [],
        }));

        const tick = (now) => {
          frameCount++;
          const elapsed = Math.round(now - start);
          for (const t of tracks) {
            const cs = getComputedStyle(t.el);
            const last = t.samples[t.samples.length - 1];
            if (!last || last.transform !== cs.transform || last.opacity !== cs.opacity) {
              t.samples.push({ t: elapsed, transform: cs.transform, opacity: cs.opacity });
            }
          }
          if (elapsed < durationMs) {
            requestAnimationFrame(tick);
          } else {
            const fps = Math.round((frameCount / Math.max(elapsed, 1)) * 1000);
            const animated = tracks
              .filter((t) => t.samples.length > 1)
              .map((t) => ({
                selector: t.selector,
                keyframesCount: t.samples.length,
                observedDurationMs: t.samples[t.samples.length - 1].t - t.samples[0].t,
                measuredFps: fps,
                first: t.samples[0],
                mid: t.samples[Math.floor(t.samples.length / 2)],
                last: t.samples[t.samples.length - 1],
              }));
            resolve(animated);
          }
        };
        requestAnimationFrame(tick);
      });
    };
  })();`;
}
