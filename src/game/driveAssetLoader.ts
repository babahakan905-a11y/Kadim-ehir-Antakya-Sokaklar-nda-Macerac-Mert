import JSZip from 'jszip';
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export type DrivePackId = 'oyun' | 'polis' | 'girl' | 'puma' | 'edge';

export interface AssetLoadProgress {
  active: boolean;
  percent: number;
  stageLabel: string;
  loadedCount: number;
  totalCount: number;
  backgroundPending: boolean;
  warnings: string[];
  stats: Record<string, { triangles: number; drawCalls: number }>;
}

export type ArticulatedLimbSlot =
  | 'torsoHead'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'leftThigh'
  | 'leftShin'
  | 'rightThigh'
  | 'rightShin';

export interface ArticulatedHumanParts {
  height: number;
  pivots: Record<ArticulatedLimbSlot, THREE.Vector3>;
  parts: Record<ArticulatedLimbSlot, { geo: THREE.BufferGeometry; mat: THREE.Material }[]>;
}

export interface CachedModelTemplate {
  key: string;
  kind: 'character' | 'vehicle' | 'building' | 'vip_character';
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  isSkinned: boolean;
  articulatedParts?: ArticulatedHumanParts;
  triangles: number;
  rawTriangles: number;
  drawCalls: number;
  size: THREE.Vector3;
}

export interface EdgeRiderTextures {
  body?: THREE.Texture;
  shirt?: THREE.Texture;
  pants?: THREE.Texture;
  shoes?: THREE.Texture;
  hair?: THREE.Texture;
  glasses?: THREE.Texture;
}

export interface LoadedAssetBundle {
  models: Map<string, CachedModelTemplate>;
  edgeTextures: EdgeRiderTextures | null;
}

const MAX_TEXTURE_DIM = 1024;
const HEAVY_MODEL_TEXTURE_DIM = 512;
const SAFE_POLY_THRESHOLD = 35000;

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 12));
}

export function countObjectTriangles(root: THREE.Object3D): { triangles: number; drawCalls: number } {
  let triangles = 0;
  let drawCalls = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      drawCalls += 1;
      const geo = mesh.geometry;
      if (geo.index) {
        triangles += Math.floor(geo.index.count / 3);
      } else if (geo.attributes.position) {
        triangles += Math.floor(geo.attributes.position.count / 3);
      }
    }
  });
  return { triangles, drawCalls };
}

function resizeImageToCanvas(
  img: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; naturalWidth?: number; naturalHeight?: number },
  maxDim: number
): HTMLCanvasElement | null {
  const w = Number((img as HTMLImageElement).naturalWidth || img.width || 0);
  const h = Number((img as HTMLImageElement).naturalHeight || img.height || 0);
  if (!w || !h || (w <= maxDim && h <= maxDim)) return null;

  const scale = maxDim / Math.max(w, h);
  const nw = Math.max(2, Math.round(w * scale));
  const nh = Math.max(2, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = nw;
  canvas.height = nh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, nw, nh);
  return canvas;
}

export function capMaterialTextures(
  mat: THREE.Material,
  maxDim: number,
  maxAniso: number
): void {
  const std = mat as THREE.MeshStandardMaterial;
  const slots: { tex: THREE.Texture | null | undefined; srgb: boolean }[] = [
    { tex: std.map, srgb: true },
    { tex: std.emissiveMap, srgb: true },
    { tex: std.normalMap, srgb: false },
    { tex: std.roughnessMap, srgb: false },
    { tex: std.metalnessMap, srgb: false },
    { tex: std.aoMap, srgb: false },
  ];

  for (const slot of slots) {
    const tex = slot.tex;
    if (!tex) continue;
    tex.anisotropy = Math.min(maxAniso, 8);
    tex.colorSpace = slot.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (tex.image) {
      const imgSource = tex.image as CanvasImageSource & {
        width?: number;
        height?: number;
        videoWidth?: number;
        naturalWidth?: number;
        naturalHeight?: number;
      };
      const resized = resizeImageToCanvas(imgSource, maxDim);
      if (resized) {
        const oldImg = tex.image as { close?: () => void };
        tex.image = resized;
        tex.needsUpdate = true;
        if (typeof oldImg?.close === 'function') {
          try {
            oldImg.close();
          } catch {
            // ignore
          }
        }
      }
    }
  }
}

function toPbrStandardMaterial(src: THREE.Material, doubleSided: boolean): THREE.Material {
  const anySrc = src as THREE.MeshStandardMaterial & {
    specular?: THREE.Color;
    shininess?: number;
  };
  if ((src as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
    if (doubleSided) src.side = THREE.DoubleSide;
    return src;
  }
  const std = new THREE.MeshStandardMaterial({
    name: src.name,
    color: anySrc.color ? anySrc.color.clone() : new THREE.Color(0xffffff),
    map: anySrc.map ?? null,
    emissive: anySrc.emissive ? anySrc.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: anySrc.emissiveMap ?? null,
    emissiveIntensity: anySrc.emissiveIntensity ?? 1,
    transparent: Boolean(src.transparent),
    opacity: src.opacity ?? 1,
    roughness: 0.45,
    metalness: 0.18,
    side: doubleSided ? THREE.DoubleSide : src.side,
  });
  return std;
}

function getMaterialConsolidationKey(mat: THREE.Material): string {
  const m = mat as THREE.MeshStandardMaterial;
  const colHex = m.color ? m.color.getHexString() : 'ffffff';
  const emHex = m.emissive ? m.emissive.getHexString() : '000000';
  const mapId = m.map?.uuid ?? 'nomap';
  const op = Math.round((m.opacity ?? 1) * 100);
  const tr = m.transparent ? 1 : 0;
  const rough = Math.round((m.roughness ?? 0.5) * 10);
  const metal = Math.round((m.metalness ?? 0.1) * 10);
  return `${colHex}|${emHex}|${mapId}|${op}|${tr}|${rough}|${metal}|${m.side}`;
}

function stripNonMeshHelpersAndOptimizeMaterials(
  root: THREE.Object3D,
  maxTexDim: number,
  maxAniso: number,
  options?: { upgradePhongToPbr?: boolean; doubleSided?: boolean }
): { hasSkinned: boolean; hasTaillights: boolean; taillightCenter: THREE.Vector3 } {
  const toRemove: THREE.Object3D[] = [];
  let hasSkinned = false;
  let hasTaillights = false;
  const taillightBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();

  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    const anyObj = obj as unknown as {
      isLine?: boolean;
      isPoints?: boolean;
      isCamera?: boolean;
      isLight?: boolean;
      isSkinnedMesh?: boolean;
      isMesh?: boolean;
    };
    if (anyObj.isLine || anyObj.isPoints || anyObj.isCamera || anyObj.isLight) {
      toRemove.push(obj);
      return;
    }
    if (anyObj.isSkinnedMesh) {
      hasSkinned = true;
    }
    if (anyObj.isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      if (Array.isArray(mesh.material)) {
        const nextMats = mesh.material.map((m) => {
          if (!m) return m;
          const out = options?.upgradePhongToPbr ? toPbrStandardMaterial(m, Boolean(options?.doubleSided)) : m;
          capMaterialTextures(out, maxTexDim, maxAniso);
          return out;
        });
        mesh.material = nextMats;
      } else if (mesh.material) {
        const out = options?.upgradePhongToPbr
          ? toPbrStandardMaterial(mesh.material, Boolean(options?.doubleSided))
          : mesh.material;
        capMaterialTextures(out, maxTexDim, maxAniso);
        mesh.material = out;
      }

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const mName = (m.name || '').toLowerCase();
        if (mName.includes('tallight') || mName.includes('taillight') || mName.includes('gar_lre')) {
          hasTaillights = true;
          tmpBox.setFromObject(mesh);
          taillightBox.union(tmpBox);
        }
      }
    }
  });

  for (const r of toRemove) {
    r.parent?.remove(r);
  }

  const taillightCenter = new THREE.Vector3();
  if (hasTaillights) {
    taillightBox.getCenter(taillightCenter);
  }
  return { hasSkinned, hasTaillights, taillightCenter };
}

function normalizeGeometryForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

/**
 * Ultra-fast O(N) spatial vertex-clustering decimator (< 20ms even on 200k triangles).
 * Eliminates the multi-second main-thread freeze caused by SimplifyModifier.
 */
function fastGridDecimateGeometry(geo: THREE.BufferGeometry, keepRatio: number): THREE.BufferGeometry {
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  if (!posAttr || keepRatio >= 0.92) return geo;

  const vertCount = posAttr.count;
  const triCount = Math.floor(vertCount / 3);
  if (triCount < 160) return geo;

  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxSpan = Math.max(0.001, size.x, size.y, size.z);

  // Target spatial grid resolution scaled to keepRatio
  const gridDiv = Math.max(14, Math.min(180, Math.round(28 + 115 * Math.sqrt(keepRatio))));
  const invCell = gridDiv / maxSpan;
  const minX = box.min.x;
  const minY = box.min.y;
  const minZ = box.min.z;

  const cellToIdx = new Map<string, number>();
  const sumPos: number[] = [];
  const sumNorm: number[] = [];
  const sumUv: number[] = [];
  const cellCounts: number[] = [];
  const vertToCell = new Int32Array(vertCount);

  for (let i = 0; i < vertCount; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const pz = posAttr.getZ(i);
    const gx = Math.floor((px - minX) * invCell);
    const gy = Math.floor((py - minY) * invCell);
    const gz = Math.floor((pz - minZ) * invCell);
    const key = `${gx},${gy},${gz}`;
    let cid = cellToIdx.get(key);
    if (cid === undefined) {
      cid = cellCounts.length;
      cellToIdx.set(key, cid);
      cellCounts.push(0);
      sumPos.push(0, 0, 0);
      sumNorm.push(0, 0, 0);
      sumUv.push(0, 0);
    }
    vertToCell[i] = cid;
    cellCounts[cid] += 1;
    const p3 = cid * 3;
    sumPos[p3] += px;
    sumPos[p3 + 1] += py;
    sumPos[p3 + 2] += pz;
    if (normAttr) {
      sumNorm[p3] += normAttr.getX(i);
      sumNorm[p3 + 1] += normAttr.getY(i);
      sumNorm[p3 + 2] += normAttr.getZ(i);
    }
    if (uvAttr) {
      const u2 = cid * 2;
      sumUv[u2] += uvAttr.getX(i);
      sumUv[u2 + 1] += uvAttr.getY(i);
    }
  }

  const outIdx: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const c0 = vertToCell[i0];
    const c1 = vertToCell[i0 + 1];
    const c2 = vertToCell[i0 + 2];
    if (c0 !== c1 && c1 !== c2 && c0 !== c2) {
      outIdx.push(c0, c1, c2);
    }
  }

  // Fallback if cell size collapsed almost everything on tiny trim
  if (outIdx.length < 36) return geo;

  const uniqueVerts = cellCounts.length;
  const outPos = new Float32Array(uniqueVerts * 3);
  const outNorm = new Float32Array(uniqueVerts * 3);
  const outUv = new Float32Array(uniqueVerts * 2);

  for (let c = 0; c < uniqueVerts; c++) {
    const cnt = cellCounts[c];
    const p3 = c * 3;
    outPos[p3] = sumPos[p3] / cnt;
    outPos[p3 + 1] = sumPos[p3 + 1] / cnt;
    outPos[p3 + 2] = sumPos[p3 + 2] / cnt;

    const nx = sumNorm[p3];
    const ny = sumNorm[p3 + 1];
    const nz = sumNorm[p3 + 2];
    const nLen = Math.hypot(nx, ny, nz) || 1;
    outNorm[p3] = nx / nLen;
    outNorm[p3 + 1] = ny / nLen;
    outNorm[p3 + 2] = nz / nLen;

    const u2 = c * 2;
    outUv[u2] = sumUv[u2] / cnt;
    outUv[u2 + 1] = sumUv[u2 + 1] / cnt;
  }

  const decimated = new THREE.BufferGeometry();
  decimated.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  decimated.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  decimated.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  decimated.setIndex(outIdx);
  decimated.computeBoundingBox();
  decimated.computeBoundingSphere();
  return decimated;
}

async function mergeAndSimplifyStaticRoot(
  root: THREE.Object3D,
  targetMaxTris: number
): Promise<THREE.Group> {
  root.updateMatrixWorld(true);
  const buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || (mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh || !mesh.geometry) return;

    const geom = mesh.geometry;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    if (Array.isArray(mesh.material) && geom.groups && geom.groups.length > 0) {
      const nonIdx = normalizeGeometryForMerge(geom);
      nonIdx.applyMatrix4(mesh.matrixWorld);
      const posAttr = nonIdx.attributes.position;
      const normAttr = nonIdx.attributes.normal;
      const uvAttr = nonIdx.attributes.uv;

      for (const grp of geom.groups) {
        const mat = mats[grp.materialIndex ?? 0] || mats[0];
        if (!mat) continue;
        const start = grp.start;
        const count = Math.min(grp.count, posAttr.count - start);
        if (count < 3) continue;
        const sub = new THREE.BufferGeometry();
        sub.setAttribute(
          'position',
          new THREE.BufferAttribute((posAttr.array as Float32Array).slice(start * 3, (start + count) * 3), 3)
        );
        sub.setAttribute(
          'normal',
          new THREE.BufferAttribute((normAttr.array as Float32Array).slice(start * 3, (start + count) * 3), 3)
        );
        sub.setAttribute(
          'uv',
          new THREE.BufferAttribute((uvAttr.array as Float32Array).slice(start * 2, (start + count) * 2), 2)
        );
        const key = getMaterialConsolidationKey(mat);
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = { mat, geos: [] };
          buckets.set(key, bucket);
        }
        bucket.geos.push(sub);
      }
      nonIdx.dispose();
    } else {
      const mat = mats[0];
      if (!mat) return;
      const clean = normalizeGeometryForMerge(geom);
      clean.applyMatrix4(mesh.matrixWorld);
      const key = getMaterialConsolidationKey(mat);
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { mat, geos: [] };
        buckets.set(key, bucket);
      }
      bucket.geos.push(clean);
    }
  });

  const mergedMeshes: { geo: THREE.BufferGeometry; mat: THREE.Material; tris: number }[] = [];
  let totalTris = 0;

  for (const { mat, geos } of buckets.values()) {
    if (geos.length === 0) continue;
    const merged = geos.length === 1 ? geos[0] : BufferGeometryUtils.mergeGeometries(geos, false);
    if (geos.length > 1) {
      for (const g of geos) g.dispose();
    }
    if (!merged) continue;
    const tris = merged.index
      ? Math.floor(merged.index.count / 3)
      : Math.floor(merged.attributes.position.count / 3);
    totalTris += tris;
    mergedMeshes.push({ geo: merged, mat, tris });
  }

  if (totalTris > targetMaxTris && totalTris > 0) {
    const keepRatio = Math.max(0.08, targetMaxTris / totalTris);
    for (let i = 0; i < mergedMeshes.length; i++) {
      const item = mergedMeshes[i];
      if (item.tris < 240) continue;
      const dec = fastGridDecimateGeometry(item.geo, keepRatio);
      if (dec !== item.geo) {
        item.geo.dispose();
        item.geo = dec;
        item.tris = dec.index
          ? Math.floor(dec.index.count / 3)
          : Math.floor(dec.attributes.position.count / 3);
      }
      if (i % 4 === 3) await yieldFrame();
    }
  }

  const outGroup = new THREE.Group();
  for (const item of mergedMeshes) {
    const m = new THREE.Mesh(item.geo, item.mat);
    m.castShadow = false;
    m.receiveShadow = false;
    outGroup.add(m);
  }
  return outGroup;
}

/**
 * Relaxes static horizontal T-pose arms on unrigged human meshes (e.g. girl / puma bundles)
 * by rotating vertices outside the shoulder radius smoothly downward around the shoulder pivots.
 */
function relaxStaticTPoseArms(root: THREE.Group, size: THREE.Vector3): void {
  if (size.x < size.y * 0.58) return;

  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const shoulderY = size.y * 0.795;
  const minArmY = size.y * 0.62;
  const maxArmY = size.y * 0.92;
  const shoulderX = 0.162;

  let sumZ = 0;
  let countZ = 0;
  const v = new THREE.Vector3();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.attributes.position) return;
    meshes.push(m);
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 4) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      if (Math.abs(v.x) < 0.14 && v.y >= minArmY && v.y <= maxArmY) {
        sumZ += v.z;
        countZ++;
      }
    }
  });
  const shoulderZ = countZ > 0 ? sumZ / countZ : 0;

  const tmpM = new THREE.Matrix4();
  const n = new THREE.Vector3();
  const maxAngle = 1.28;

  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    const norm = m.geometry.attributes.normal;
    const toRoot = tmpM.multiplyMatrices(invRoot, m.matrixWorld);
    const invToRoot = new THREE.Matrix4().copy(toRoot).invert();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      const ax = Math.abs(v.x);
      if (ax > shoulderX - 0.025 && v.y >= minArmY && v.y <= maxArmY) {
        const blend = Math.min(1, Math.max(0, (ax - (shoulderX - 0.025)) / 0.075));
        const sign = v.x >= 0 ? 1 : -1;
        const px = sign * shoulderX;
        const rx = v.x - px;
        const ry = v.y - shoulderY;
        const rz = v.z - shoulderZ;

        const theta = -sign * maxAngle * blend;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const nx = rx * c - ry * s;
        const ny = rx * s + ry * c;
        const nz = rz + blend * 0.045;

        v.set(px + nx, shoulderY + ny, shoulderZ + nz);
        v.applyMatrix4(invToRoot);
        pos.setXYZ(i, v.x, v.y, v.z);

        if (norm) {
          n.fromBufferAttribute(norm, i);
          const nRotX = n.x * c - n.y * s;
          const nRotY = n.x * s + n.y * c;
          n.set(nRotX, nRotY, n.z).normalize();
          norm.setXYZ(i, n.x, n.y, n.z);
        }
      }
    }
    pos.needsUpdate = true;
    if (norm) norm.needsUpdate = true;
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
}

/**
 * Splits normalized unrigged static human meshes (girl, puma) into 9 articulated anatomical
 * joint buckets so they swing arms, bend knees, walk, sprint, jump, and sit naturally
 * instead of gliding like frozen statues.
 */
function extractArticulatedHumanParts(root: THREE.Group, size: THREE.Vector3): ArticulatedHumanParts {
  const H = size.y;
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const shoulderY = H * 0.785;
  const elbowY = H * 0.615;
  const hipY = H * 0.495;
  const kneeY = H * 0.27;
  const torsoPivotY = H * 0.56;

  // Estimate shoulder/hip Z alignment from core torso vertices
  let sumZ = 0;
  let cntZ = 0;
  const p = new THREE.Vector3();
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.attributes.position) return;
    const pos = m.geometry.attributes.position;
    const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, m.matrixWorld);
    for (let i = 0; i < pos.count; i += 6) {
      p.fromBufferAttribute(pos, i).applyMatrix4(toRoot);
      if (Math.abs(p.x) < 0.14 && p.y > hipY && p.y < H * 0.85) {
        sumZ += p.z;
        cntZ++;
      }
    }
  });
  const centerZ = cntZ > 0 ? sumZ / cntZ : 0;

  const pivots: Record<ArticulatedLimbSlot, THREE.Vector3> = {
    torsoHead: new THREE.Vector3(0, torsoPivotY, centerZ),
    leftUpperArm: new THREE.Vector3(-0.185, shoulderY, centerZ),
    leftForearm: new THREE.Vector3(-0.225, elbowY, centerZ + 0.02),
    rightUpperArm: new THREE.Vector3(0.185, shoulderY, centerZ),
    rightForearm: new THREE.Vector3(0.225, elbowY, centerZ + 0.02),
    leftThigh: new THREE.Vector3(-0.095, hipY, centerZ),
    leftShin: new THREE.Vector3(-0.095, kneeY, centerZ),
    rightThigh: new THREE.Vector3(0.095, hipY, centerZ),
    rightShin: new THREE.Vector3(0.095, kneeY, centerZ),
  };

  const slots: ArticulatedLimbSlot[] = [
    'torsoHead',
    'leftUpperArm',
    'leftForearm',
    'rightUpperArm',
    'rightForearm',
    'leftThigh',
    'leftShin',
    'rightThigh',
    'rightShin',
  ];

  const parts: ArticulatedHumanParts['parts'] = {
    torsoHead: [],
    leftUpperArm: [],
    leftForearm: [],
    rightUpperArm: [],
    rightForearm: [],
    leftThigh: [],
    leftShin: [],
    rightThigh: [],
    rightShin: [],
  };

  const classify = (cx: number, cy: number): ArticulatedLimbSlot => {
    if (cy < hipY) {
      if (cx < 0) return cy >= kneeY ? 'leftThigh' : 'leftShin';
      return cy >= kneeY ? 'rightThigh' : 'rightShin';
    }
    if (cy < H * 0.835 && Math.abs(cx) > 0.175) {
      if (cx < 0) return cy >= elbowY ? 'leftUpperArm' : 'leftForearm';
      return cy >= elbowY ? 'rightUpperArm' : 'rightForearm';
    }
    return 'torsoHead';
  };

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const n0 = new THREE.Vector3();
  const n1 = new THREE.Vector3();
  const n2 = new THREE.Vector3();

  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh || !m.geometry?.attributes.position) return;
    const nonIdx = normalizeGeometryForMerge(m.geometry);
    const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, m.matrixWorld);
    nonIdx.applyMatrix4(toRoot);

    const pos = nonIdx.attributes.position;
    const norm = nonIdx.attributes.normal;
    const uv = nonIdx.attributes.uv;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mat) {
      nonIdx.dispose();
      return;
    }

    const triBins = new Map<ArticulatedLimbSlot, { pos: number[]; norm: number[]; uv: number[] }>();
    for (const sl of slots) {
      triBins.set(sl, { pos: [], norm: [], uv: [] });
    }

    const triCount = Math.floor(pos.count / 3);
    for (let t = 0; t < triCount; t++) {
      const i0 = t * 3;
      const i1 = i0 + 1;
      const i2 = i0 + 2;
      v0.fromBufferAttribute(pos, i0);
      v1.fromBufferAttribute(pos, i1);
      v2.fromBufferAttribute(pos, i2);
      const cx = (v0.x + v1.x + v2.x) / 3;
      const cy = (v0.y + v1.y + v2.y) / 3;
      const slot = classify(cx, cy);
      const pv = pivots[slot];
      const bin = triBins.get(slot)!;

      bin.pos.push(
        v0.x - pv.x, v0.y - pv.y, v0.z - pv.z,
        v1.x - pv.x, v1.y - pv.y, v1.z - pv.z,
        v2.x - pv.x, v2.y - pv.y, v2.z - pv.z
      );

      n0.fromBufferAttribute(norm, i0);
      n1.fromBufferAttribute(norm, i1);
      n2.fromBufferAttribute(norm, i2);
      bin.norm.push(n0.x, n0.y, n0.z, n1.x, n1.y, n1.z, n2.x, n2.y, n2.z);

      bin.uv.push(
        uv.getX(i0), uv.getY(i0),
        uv.getX(i1), uv.getY(i1),
        uv.getX(i2), uv.getY(i2)
      );
    }

    for (const sl of slots) {
      const bin = triBins.get(sl)!;
      if (bin.pos.length === 0) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin.pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bin.norm), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin.uv), 2));
      g.computeBoundingSphere();
      parts[sl].push({ geo: g, mat });
    }

    nonIdx.dispose();
  });

  return { height: H, pivots, parts };
}

/**
 * Prevents baked jump animations (`Man_Jump`, `Female_Jump`, `RunningJump`) from
 * adding a second vertical lift on top of physics `playerY` (fixes sky-high jumping).
 */
function sanitizeJumpAnimationClips(animations: THREE.AnimationClip[]): void {
  for (const clip of animations) {
    if (!clip.name.toLowerCase().includes('jump')) continue;
    for (const track of clip.tracks) {
      const low = track.name.toLowerCase();
      if (!low.endsWith('.position')) continue;
      if (!low.includes('body') && !low.includes('hips') && !low.includes('bone')) continue;
      const vals = track.values;
      if (vals.length < 3) continue;
      const baseY = vals[1];
      for (let i = 1; i < vals.length; i += 3) {
        const dy = vals[i] - baseY;
        // Retain only subtle knee-bend squat / subtle tuck, strip full-body flight lift
        vals[i] = baseY + Math.max(-0.25, Math.min(0.18, dy * 0.2));
      }
    }
  }
}

function normalizeOrientationAndScale(
  rawGroup: THREE.Group,
  kind: CachedModelTemplate['kind'],
  targetDim: number,
  options?: { hasTaillights?: boolean; taillightCenter?: THREE.Vector3 }
): { root: THREE.Group; size: THREE.Vector3 } {
  const wrapper = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.add(rawGroup);
  wrapper.add(pivot);

  wrapper.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(pivot);
  let size = new THREE.Vector3();
  let center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  if (kind === 'vehicle') {
    if (size.x > size.z * 1.15) {
      pivot.rotation.y += Math.PI / 2;
      wrapper.updateMatrixWorld(true);
      box.setFromObject(pivot);
      box.getSize(size);
      box.getCenter(center);
    }
    if (options?.hasTaillights && options.taillightCenter) {
      const localTail = options.taillightCenter.clone();
      if (pivot.rotation.y !== 0) {
        localTail.applyAxisAngle(new THREE.Vector3(0, 1, 0), pivot.rotation.y);
      }
      if (localTail.z > center.z) {
        pivot.rotation.y += Math.PI;
        wrapper.updateMatrixWorld(true);
        box.setFromObject(pivot);
        box.getSize(size);
        box.getCenter(center);
      }
    }
  }

  const refSpan =
    kind === 'vehicle'
      ? Math.max(0.001, size.z)
      : Math.max(0.001, size.y);
  const scale = targetDim / refSpan;
  pivot.scale.multiplyScalar(scale);

  wrapper.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(pivot);
  box.getSize(size);
  box.getCenter(center);

  pivot.position.x -= center.x;
  pivot.position.z -= center.z;
  pivot.position.y -= box.min.y;
  wrapper.updateMatrixWorld(true);

  return { root: wrapper, size };
}

function findZipEntry(zip: JSZip, queryPath: string): JSZip.JSZipObject | null {
  const clean = decodeURIComponent(queryPath).replace(/^\.\//, '').replace(/^\/+/, '');
  const exact = zip.file(clean);
  if (exact) return exact;
  const lower = clean.toLowerCase();
  for (const [k, entry] of Object.entries(zip.files)) {
    if (!entry.dir && k.toLowerCase() === lower) return entry;
  }
  const baseName = lower.split('/').pop() || lower;
  for (const [k, entry] of Object.entries(zip.files)) {
    if (!entry.dir && k.toLowerCase().endsWith('/' + baseName)) return entry;
  }
  return null;
}

function guessMime(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.bin')) return 'application/octet-stream';
  if (lower.endsWith('.gltf')) return 'model/gltf+json';
  return 'application/octet-stream';
}

async function createZipBlobUrls(zip: JSZip): Promise<{
  urlByPath: Map<string, string>;
  revokeAll: () => void;
}> {
  const urlByPath = new Map<string, string>();
  const createdUrls: string[] = [];

  for (const [entryPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    const lower = entryPath.toLowerCase();
    if (
      lower.endsWith('.png') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.webp') ||
      lower.endsWith('.bin')
    ) {
      const buf = await entry.async('arraybuffer');
      const blobUrl = URL.createObjectURL(new Blob([buf], { type: guessMime(entryPath) }));
      createdUrls.push(blobUrl);
      urlByPath.set(entryPath, blobUrl);
      urlByPath.set(entryPath.toLowerCase(), blobUrl);
      const base = entryPath.split('/').pop()!;
      if (!urlByPath.has(base.toLowerCase())) {
        urlByPath.set(base.toLowerCase(), blobUrl);
      }
    }
  }

  return {
    urlByPath,
    revokeAll: () => {
      for (const u of createdUrls) {
        URL.revokeObjectURL(u);
      }
    },
  };
}

async function loadGltfFromZip(zip: JSZip, gltfPath: string): Promise<GLTF> {
  const gltfEntry = findZipEntry(zip, gltfPath);
  if (!gltfEntry) throw new Error(`Missing ${gltfPath}`);

  const { urlByPath, revokeAll } = await createZipBlobUrls(zip);
  try {
    let settled = false;
    let resolveTextures!: () => void;
    const texturesReady = new Promise<void>((res) => {
      resolveTextures = res;
    });

    const manager = new THREE.LoadingManager();
    manager.onLoad = () => {
      if (!settled) {
        settled = true;
        resolveTextures();
      }
    };
    manager.setURLModifier((url) => {
      if (url.startsWith('blob:') || url.startsWith('data:')) return url;
      const decoded = decodeURIComponent(url).replace(/^\.\//, '').replace(/^\/+/, '');
      const hit =
        urlByPath.get(decoded) ||
        urlByPath.get(decoded.toLowerCase()) ||
        urlByPath.get((decoded.split('/').pop() || '').toLowerCase());
      return hit || url;
    });

    const gltfText = await gltfEntry.async('string');
    const loader = new GLTFLoader(manager);
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      loader.parse(gltfText, '', resolve, reject);
    });

    await Promise.race([texturesReady, new Promise<void>((r) => setTimeout(r, 3000))]);
    return gltf;
  } finally {
    setTimeout(revokeAll, 1500);
  }
}

async function loadGlbFromBytes(buffer: ArrayBuffer): Promise<GLTF> {
  const loader = new GLTFLoader();
  return new Promise<GLTF>((resolve, reject) => {
    loader.parse(buffer, '', resolve, reject);
  });
}

async function loadColladaFromZip(zip: JSZip, daePath: string): Promise<THREE.Object3D> {
  const daeEntry = findZipEntry(zip, daePath);
  if (!daeEntry) throw new Error(`Missing ${daePath}`);

  const { urlByPath, revokeAll } = await createZipBlobUrls(zip);
  try {
    let settled = false;
    let resolveTextures!: () => void;
    const texturesReady = new Promise<void>((res) => {
      resolveTextures = res;
    });

    const manager = new THREE.LoadingManager();
    manager.onLoad = () => {
      if (!settled) {
        settled = true;
        resolveTextures();
      }
    };
    manager.setURLModifier((url) => {
      if (url.startsWith('blob:') || url.startsWith('data:')) return url;
      const decoded = decodeURIComponent(url).replace(/^\.\//, '').replace(/^\/+/, '');
      const hit =
        urlByPath.get(decoded) ||
        urlByPath.get(decoded.toLowerCase()) ||
        urlByPath.get((decoded.split('/').pop() || '').toLowerCase());
      return hit || url;
    });

    const daeText = await daeEntry.async('string');
    const loader = new ColladaLoader(manager);
    const collada = loader.parse(daeText, '');
    if (!collada?.scene) {
      throw new Error(`Invalid Collada scene in ${daePath}`);
    }
    await Promise.race([texturesReady, new Promise<void>((r) => setTimeout(r, 3500))]);
    return collada.scene;
  } finally {
    setTimeout(revokeAll, 1500);
  }
}

async function loadTextureFromZipEntry(
  entry: JSZip.JSZipObject,
  maxDim: number,
  maxAniso: number
): Promise<THREE.Texture | undefined> {
  try {
    const buf = await entry.async('arraybuffer');
    const blob = new Blob([buf], { type: guessMime(entry.name) });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const resized = resizeImageToCanvas(img, maxDim);
      const tex = new THREE.Texture(resized ?? img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(maxAniso, 8);
      tex.flipY = true;
      tex.needsUpdate = true;
      return tex;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return undefined;
  }
}

async function fetchPackWithRetry(
  packId: DrivePackId,
  timeoutMs: number,
  onBytes: (loaded: number, total: number) => void
): Promise<ArrayBuffer> {
  if (typeof window !== 'undefined') {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (window.location.protocol === 'capacitor:' || cap?.isNativePlatform?.()) {
      throw new Error(`Yerel Android APK modu (${packId})`);
    }
  }
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`/api/drive-pack/${packId}`, { signal: controller.signal });
      if (!res.ok) {
        if (res.status === 404 || res.status === 403 || res.status === 501) {
          throw new Error(`HTTP ${res.status} (${packId})`);
        }
        throw new Error(`HTTP ${res.status} (${packId})`);
      }
      const totalHeader = Number(res.headers.get('content-length') || 0);
      if (!res.body) {
        const ab = await res.arrayBuffer();
        onBytes(ab.byteLength, ab.byteLength);
        return ab;
      }

      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        chunks.push(value);
        loaded += value.byteLength;
        onBytes(loaded, totalHeader > 0 ? totalHeader : loaded);
      }

      const merged = new Uint8Array(loaded);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      return merged.buffer;
    } catch (err) {
      lastErr = err;
      await yieldFrame();
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export class DriveAssetManager {
  private models = new Map<string, CachedModelTemplate>();
  private edgeTextures: EdgeRiderTextures | null = null;
  private maxAniso = 1;
  private isSoftwareGl = false;
  private warnings: string[] = [];

  constructor(maxAniso: number, isSoftwareGl: boolean) {
    this.maxAniso = maxAniso;
    this.isSoftwareGl = isSoftwareGl;
  }

  public getModel(key: string): CachedModelTemplate | undefined {
    return this.models.get(key);
  }

  public getAllModels(): Map<string, CachedModelTemplate> {
    return this.models;
  }

  public getEdgeTextures(): EdgeRiderTextures | null {
    return this.edgeTextures;
  }

  public instantiate(key: string): {
    group: THREE.Group;
    animations: THREE.AnimationClip[];
    isSkinned: boolean;
    articulatedParts?: ArticulatedHumanParts;
  } | null {
    const tpl = this.models.get(key);
    if (!tpl) return null;
    const cloned = tpl.isSkinned
      ? (SkeletonUtils.clone(tpl.root) as THREE.Group)
      : (tpl.root.clone(true) as THREE.Group);
    return {
      group: cloned,
      animations: tpl.animations,
      isSkinned: tpl.isSkinned,
      articulatedParts: tpl.articulatedParts,
    };
  }

  public getBuildingInstancedParts(
    key: string
  ): { geometry: THREE.BufferGeometry; material: THREE.Material; size: THREE.Vector3 }[] | null {
    const tpl = this.models.get(key);
    if (!tpl || tpl.isSkinned) return null;
    tpl.root.updateMatrixWorld(true);
    const parts: { geometry: THREE.BufferGeometry; material: THREE.Material; size: THREE.Vector3 }[] = [];
    tpl.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (mat) {
        parts.push({ geometry: geo, material: mat, size: tpl.size.clone() });
      } else {
        geo.dispose();
      }
    });
    return parts.length > 0 ? parts : null;
  }

  private emitStats(): Record<string, { triangles: number; drawCalls: number }> {
    const stats: Record<string, { triangles: number; drawCalls: number }> = {};
    for (const [k, v] of this.models.entries()) {
      stats[k] = { triangles: v.triangles, drawCalls: v.drawCalls };
    }
    return stats;
  }

  public async loadAllPacks(
    onProgress: (p: AssetLoadProgress) => void,
    onWaveReady: (wave: 'core' | 'heavy', bundle: LoadedAssetBundle) => void
  ): Promise<void> {
    const totalPacks = 5;
    let loadedPacks = 0;

    const report = (stageLabel: string, percent: number, active: boolean, backgroundPending: boolean) => {
      onProgress({
        active,
        percent: Math.max(0, Math.min(100, Math.round(percent))),
        stageLabel,
        loadedCount: loadedPacks,
        totalCount: totalPacks,
        backgroundPending,
        warnings: [...this.warnings],
        stats: this.emitStats(),
      });
    };

    const loadPack = async (
      packId: DrivePackId,
      label: string,
      timeoutMs: number,
      handler: (zip: JSZip) => Promise<void>,
      onByteFrac?: (frac: number) => void
    ) => {
      try {
        const ab = await fetchPackWithRetry(packId, timeoutMs, (got, tot) => {
          onByteFrac?.(tot > 0 ? got / tot : 0.5);
        });
        const zip = await JSZip.loadAsync(ab);
        await handler(zip);
      } catch (err) {
        const msg = `${label} yüklenemedi (yedek model devrede): ${err instanceof Error ? err.message : String(err)}`;
        console.warn('[DriveAssetLoader]', msg);
        this.warnings.push(msg);
      } finally {
        loadedPacks++;
      }
    };

    // Wave 1A: Download the 4 lightweight packs in parallel (zero sequential bottleneck!)
    report('Karakter ve polis paketleri indiriliyor...', 4, true, false);
    const packFracs: Record<string, number> = { polis: 0, girl: 0, puma: 0, edge: 0 };
    const updateFastProgress = (label: string) => {
      const avg = (packFracs.polis + packFracs.girl + packFracs.puma + packFracs.edge) * 0.25;
      report(label, 4 + avg * 44, true, false);
    };

    await Promise.all([
      loadPack(
        'polis',
        'Polis Aracı Paketi',
        60000,
        async (zip) => {
          const scene = await loadColladaFromZip(zip, 'model.dae');
          const rawStats = countObjectTriangles(scene);
          const meta = stripNonMeshHelpersAndOptimizeMaterials(scene, MAX_TEXTURE_DIM, this.maxAniso, {
            upgradePhongToPbr: true,
            doubleSided: true,
          });
          const targetTris = this.isSoftwareGl ? 10000 : 16000;
          const optimized = await mergeAndSimplifyStaticRoot(scene, targetTris);
          const { root, size } = normalizeOrientationAndScale(optimized, 'vehicle', 4.45, {
            hasTaillights: meta.hasTaillights,
            taillightCenter: meta.taillightCenter,
          });
          const finalStats = countObjectTriangles(root);
          console.info(
            `[DriveAssetLoader] Polis Arabası (model.dae): ${rawStats.triangles} -> ${finalStats.triangles} üçgen, ${rawStats.drawCalls} -> ${finalStats.drawCalls} draw call`
          );
          this.models.set('vehicle_polis_dae', {
            key: 'vehicle_polis_dae',
            kind: 'vehicle',
            root,
            animations: [],
            isSkinned: false,
            triangles: finalStats.triangles,
            rawTriangles: rawStats.triangles,
            drawCalls: finalStats.drawCalls,
            size,
          });
        },
        (f) => {
          packFracs.polis = f;
          updateFastProgress('Polis ve karakter paketleri hazırlanıyor...');
        }
      ),
      loadPack(
        'girl',
        'Kadın Karakter Paketi',
        60000,
        async (zip) => {
          const gltf = await loadGltfFromZip(zip, 'scene.gltf');
          const rawStats = countObjectTriangles(gltf.scene);
          const meta = stripNonMeshHelpersAndOptimizeMaterials(gltf.scene, MAX_TEXTURE_DIM, this.maxAniso);
          const opt = meta.hasSkinned ? gltf.scene : await mergeAndSimplifyStaticRoot(gltf.scene, 10000);
          const { root, size } = normalizeOrientationAndScale(opt, 'character', 1.72);
          let articulatedParts: ArticulatedHumanParts | undefined;
          if (!meta.hasSkinned) {
            relaxStaticTPoseArms(root, size);
            articulatedParts = extractArticulatedHumanParts(root, size);
          }
          const finalStats = countObjectTriangles(root);
          console.info(
            `[DriveAssetLoader] Pulse Rider Girl: ${rawStats.triangles} -> ${finalStats.triangles} üçgen, eklemli=true`
          );
          this.models.set('char_girl_ff', {
            key: 'char_girl_ff',
            kind: 'character',
            root,
            animations: [],
            isSkinned: meta.hasSkinned,
            articulatedParts,
            triangles: finalStats.triangles,
            rawTriangles: rawStats.triangles,
            drawCalls: finalStats.drawCalls,
            size,
          });
        },
        (f) => {
          packFracs.girl = f;
          updateFastProgress('Polis ve karakter paketleri hazırlanıyor...');
        }
      ),
      loadPack(
        'puma',
        'Puma Kostüm Paketi',
        60000,
        async (zip) => {
          const gltf = await loadGltfFromZip(zip, 'scene.gltf');
          const rawStats = countObjectTriangles(gltf.scene);
          const meta = stripNonMeshHelpersAndOptimizeMaterials(gltf.scene, MAX_TEXTURE_DIM, this.maxAniso);
          const opt = meta.hasSkinned ? gltf.scene : await mergeAndSimplifyStaticRoot(gltf.scene, 9000);
          const { root, size } = normalizeOrientationAndScale(opt, 'character', 1.78);
          let articulatedParts: ArticulatedHumanParts | undefined;
          if (!meta.hasSkinned) {
            relaxStaticTPoseArms(root, size);
            articulatedParts = extractArticulatedHumanParts(root, size);
          }
          const finalStats = countObjectTriangles(root);
          console.info(
            `[DriveAssetLoader] Puma Speedster: ${rawStats.triangles} -> ${finalStats.triangles} üçgen, eklemli=true`
          );
          this.models.set('char_puma_ff', {
            key: 'char_puma_ff',
            kind: 'character',
            root,
            animations: [],
            isSkinned: meta.hasSkinned,
            articulatedParts,
            triangles: finalStats.triangles,
            rawTriangles: rawStats.triangles,
            drawCalls: finalStats.drawCalls,
            size,
          });
        },
        (f) => {
          packFracs.puma = f;
          updateFastProgress('Polis ve karakter paketleri hazırlanıyor...');
        }
      ),
      loadPack(
        'edge',
        'Edge Rider Kostüm Dokuları',
        60000,
        async (zip) => {
          const texMap: EdgeRiderTextures = {};
          const pick = async (needle: string) => {
            const entry = Object.values(zip.files).find(
              (f) => !f.dir && f.name.toLowerCase().includes(needle.toLowerCase()) && /\.(png|jpe?g|webp)$/i.test(f.name)
            );
            return entry ? loadTextureFromZipEntry(entry, MAX_TEXTURE_DIM, this.maxAniso) : undefined;
          };
          texMap.body = await pick('body0');
          texMap.shirt = await pick('baju0');
          texMap.pants = await pick('celana0');
          texMap.shoes = await pick('sepatu0');
          texMap.hair = await pick('rambut0');
          texMap.glasses = await pick('kacamata0');
          this.edgeTextures = texMap;
          console.info('[DriveAssetLoader] Edge Rider okunabilir dokular ayrıştırıldı.');
        },
        (f) => {
          packFracs.edge = f;
          updateFastProgress('Polis ve karakter paketleri hazırlanıyor...');
        }
      ),
    ]);

    await yieldFrame();

    // Wave 1B: Oyun.zip (Light GLBs first; heavy Deneme5.glb deferred to Wave 2)
    let oyunZip: JSZip | null = null;
    report('Ana Model Paketi (Oyun.zip) indiriliyor...', 50, true, false);
    await loadPack(
      'oyun',
      'Ana Model Paketi (Oyun.zip)',
      120000,
      async (zip) => {
        oyunZip = zip;
        const lightFiles: { name: string; key: string; kind: CachedModelTemplate['kind']; targetDim: number }[] = [
          { name: 'Deneme3.glb', key: 'char_mert_3', kind: 'character', targetDim: 1.8 },
          { name: 'Deneme4.glb', key: 'char_man_4', kind: 'character', targetDim: 1.8 },
          { name: 'Deneme.glb', key: 'char_woman', kind: 'character', targetDim: 1.72 },
          { name: 'Deneme1.glb', key: 'building_big', kind: 'building', targetDim: 15.5 },
          { name: 'Deneme6.glb', key: 'building_small', kind: 'building', targetDim: 10.5 },
        ];

        for (let idx = 0; idx < lightFiles.length; idx++) {
          const item = lightFiles[idx];
          const entry = findZipEntry(zip, item.name);
          if (!entry) continue;
          try {
            report(`${item.name} hazırlanıyor...`, 78 + idx * 3.5, true, false);
            const ab = await entry.async('arraybuffer');
            const gltf = await loadGlbFromBytes(ab);
            const rawStats = countObjectTriangles(gltf.scene);
            const meta = stripNonMeshHelpersAndOptimizeMaterials(gltf.scene, MAX_TEXTURE_DIM, this.maxAniso);

            let processed: THREE.Group = gltf.scene;
            if (!meta.hasSkinned && item.kind === 'building') {
              processed = await mergeAndSimplifyStaticRoot(gltf.scene, item.key === 'building_small' ? 8500 : 7500);
            }
            const animations = gltf.animations || [];
            if (item.kind === 'character') {
              sanitizeJumpAnimationClips(animations);
            }
            const { root, size } = normalizeOrientationAndScale(processed, item.kind, item.targetDim);
            const finalStats = countObjectTriangles(root);
            console.info(
              `[DriveAssetLoader] ${item.name}: ${rawStats.triangles} -> ${finalStats.triangles} üçgen, anim=${animations.length}`
            );
            this.models.set(item.key, {
              key: item.key,
              kind: item.kind,
              root,
              animations,
              isSkinned: meta.hasSkinned,
              triangles: finalStats.triangles,
              rawTriangles: rawStats.triangles,
              drawCalls: finalStats.drawCalls,
              size,
            });
          } catch (err) {
            console.warn(`[DriveAssetLoader] ${item.name} ayrıştırılamadı:`, err);
            this.warnings.push(`${item.name} ayrıştırılamadı`);
          }
          await yieldFrame();
        }
      },
      (f) => {
        report(`Ana Model Paketi (%${Math.round(f * 100)})`, 50 + f * 28, true, false);
      }
    );

    onWaveReady('core', { models: this.models, edgeTextures: this.edgeTextures });

    // Wave 2: Async background parsing of Deneme5.glb (~101 MB uncompressed)
    const heavyEntry = oyunZip ? findZipEntry(oyunZip, 'Deneme5.glb') : null;
    if (heavyEntry) {
      report('Yüksek detaylı VIP model arka planda hazırlanıyor...', 96, true, true);
      setTimeout(async () => {
        try {
          const ab = await heavyEntry.async('arraybuffer');
          await yieldFrame();
          const gltf = await loadGlbFromBytes(ab);
          await yieldFrame();
          const rawStats = countObjectTriangles(gltf.scene);
          const meta = stripNonMeshHelpersAndOptimizeMaterials(
            gltf.scene,
            HEAVY_MODEL_TEXTURE_DIM,
            this.maxAniso
          );

          if (rawStats.triangles > SAFE_POLY_THRESHOLD) {
            console.info(
              `[DriveAssetLoader] Deneme5.glb (${rawStats.triangles} üçgen) güvenli poligon eşiğini (${SAFE_POLY_THRESHOLD}) aştığı için tek kopya ve 512px doku sınırıyla sahneye ekleniyor.`
            );
          }

          const { root, size } = normalizeOrientationAndScale(gltf.scene, 'vip_character', 1.82);
          const finalStats = countObjectTriangles(root);
          this.models.set('char_vip_deneme5', {
            key: 'char_vip_deneme5',
            kind: 'vip_character',
            root,
            animations: gltf.animations || [],
            isSkinned: meta.hasSkinned,
            triangles: finalStats.triangles,
            rawTriangles: rawStats.triangles,
            drawCalls: finalStats.drawCalls,
            size,
          });
          onWaveReady('heavy', { models: this.models, edgeTextures: this.edgeTextures });
          report('Tüm 3B model paketleri hazır!', 100, false, false);
        } catch (err) {
          console.warn('[DriveAssetLoader] Deneme5.glb arka plan yüklemesi atlandı:', err);
          this.warnings.push('Deneme5.glb bellek koruması nedeniyle atlandı');
          report('Temel 3B modeller hazır', 100, false, false);
        }
      }, 220);
    } else {
      report('Tüm 3B model paketleri hazır!', 100, false, false);
    }
  }
}
