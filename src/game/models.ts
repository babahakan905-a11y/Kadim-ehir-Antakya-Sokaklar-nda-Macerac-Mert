import * as THREE from 'three';
import {
  BRIDGES,
  BUILDINGS,
  BuildingCollider,
  CAFE_CLUSTERS,
  CIVIC_LANDMARKS,
  ENTERABLE_SHOPS,
  EnterableShopDef,
  FOOD_STALLS,
  GRADE_PASSES,
  GradePassDef,
  MOUNTAIN_X_START,
  MOSQUES,
  MosqueDef,
  PARK_BENCHES,
  PARK_TREES,
  PARK_WALK_PATHS,
  PARK_ZONES,
  RIVER_CENTER_X,
  ROADS,
  ROUNDABOUTS,
  RoundaboutDef,
  SANAYI_ZONE,
  SEA_X_START,
  SIDEWALK_BLOCKS,
  TRAFFIC_INTERSECTIONS,
  TRAFFIC_SIGNS,
  TRASH_BINS,
  UNDERPASSES,
  UZUN_CARSI_SHOPS,
  VehicleSpec,
  WOODEN_GAZEBOS,
  getGradePassRawElevation,
  getGroundHeight,
} from './worldData';
import {
  CharacterVariant,
  createAsphaltBumpTexture,
  createAsphaltTexture,
  createBakkalShelfTexture,
  createButcherShowcaseTexture,
  createCarGlassTexture,
  createCarLiveryTexture,
  createCharacterTextures,
  createCobbleTexture,
  createContactShadowTexture,
  createFacilitySignTexture,
  createGrassParkTexture,
  createHomeTvTexture,
  createKuyumcuShowcaseTexture,
  createManavCrateTexture,
  createMarketAisleTexture,
  createMobeseSignTexture,
  createModernGlassTexture,
  createMonumentPlaqueTexture,
  createMosqueTileTexture,
  createNeonSignTexture,
  createPlainAsphaltTexture,
  createPlateTexture,
  createPosCheckoutTexture,
  createPrayerCarpetTexture,
  createSariyerColaTexture,
  createSidewalkBumpTexture,
  createSidewalkTileTexture,
  createSignTexture,
  createStoneWallBumpTexture,
  createStoneWallTexture,
  createStreetSignTexture,
  createTelefoncuShowcaseTexture,
  createTrafficSignTexture,
  createTreeBarkTexture,
  createTurkishFlagTexture,
  createUludagGazozTexture,
  createWaterRippleTexture,
} from './textures';

export interface PlayerRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  torso: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  head: THREE.Group;
  shadowDisc: THREE.Mesh;
}

export type VehicleDriverMode = 'none' | 'civilian' | 'police' | 'player';

export interface VehicleRig {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  proceduralBodyGroup: THREE.Group;
  beaconMount?: THREE.Group;
  wheels: THREE.Group[]; // [FL, FR, RL, RR]
  driverGroup: THREE.Group;
  driverTorso: THREE.Mesh;
  driverCap: THREE.Group;
  driverGlasses: THREE.Group;
  headlightBeams: THREE.Group;
  redBeacon?: THREE.Mesh;
  blueBeacon?: THREE.Mesh;
  whiteBeacon?: THREE.Mesh;
  redGlow?: THREE.Mesh;
  blueGlow?: THREE.Mesh;
  whiteGlow?: THREE.Mesh;
  shadowDisc: THREE.Mesh;
}

interface CharSharedGeos {
  torsoGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  skullGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  earGeo: THREE.BufferGeometry;
  hairGeo: THREE.BufferGeometry;
  lensGeo: THREE.BufferGeometry;
  bridgeGeo: THREE.BufferGeometry;
  capCrownGeo: THREE.BufferGeometry;
  capVisorGeo: THREE.BufferGeometry;
  upperArmGeo: THREE.BufferGeometry;
  forearmGeo: THREE.BufferGeometry;
  elbowGeo: THREE.BufferGeometry;
  handGeo: THREE.BufferGeometry;
  thighGeo: THREE.BufferGeometry;
  shinGeo: THREE.BufferGeometry;
  kneeGeo: THREE.BufferGeometry;
  shoeSoleGeo: THREE.BufferGeometry;
  shoeUpperGeo: THREE.BufferGeometry;
  shadowGeo: THREE.BufferGeometry;
  teaCupGeo: THREE.BufferGeometry;
  eyeScleraGeo: THREE.BufferGeometry;
  eyeIrisGeo: THREE.BufferGeometry;
  browGeo: THREE.BufferGeometry;
  mouthGeo: THREE.BufferGeometry;
  hairTuftGeo: THREE.BufferGeometry;
  backpackGeo: THREE.BufferGeometry;
  strapGeo: THREE.BufferGeometry;
}

interface CharVariantMats {
  torsoMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  soleMat: THREE.MeshStandardMaterial;
  shoeUpperMat: THREE.MeshStandardMaterial;
  glassesMat: THREE.MeshStandardMaterial;
  capMat: THREE.MeshStandardMaterial;
  capVisorMat: THREE.MeshStandardMaterial;
  eyeScleraMat: THREE.MeshStandardMaterial;
  eyeIrisMat: THREE.MeshStandardMaterial;
  mouthMat: THREE.MeshStandardMaterial;
  packMat: THREE.MeshStandardMaterial;
}

let cachedCharGeos: CharSharedGeos | null = null;
const cachedCharMats = new Map<CharacterVariant, CharVariantMats>();
let cachedCharShadowMat: THREE.MeshBasicMaterial | null = null;

function getSharedCharGeos(): CharSharedGeos {
  if (cachedCharGeos) return cachedCharGeos;
  const profile = [
    new THREE.Vector2(0.01, -0.3),
    new THREE.Vector2(0.20, -0.29),
    new THREE.Vector2(0.21, -0.1),
    new THREE.Vector2(0.255, 0.12),
    new THREE.Vector2(0.275, 0.25),
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.11, 0.36),
    new THREE.Vector2(0.01, 0.36),
  ];
  const torsoGeo = new THREE.LatheGeometry(profile, 14, Math.PI * 0.5, Math.PI * 2);
  const earGeo = new THREE.SphereGeometry(0.036, 7, 7);
  earGeo.scale(0.55, 1.1, 0.75);
  const upperArmGeo = new THREE.CylinderGeometry(0.072, 0.062, 0.24, 9);
  upperArmGeo.translate(0, -0.12, 0);
  const forearmGeo = new THREE.CylinderGeometry(0.058, 0.048, 0.23, 9);
  forearmGeo.translate(0, -0.115, 0);
  const elbowGeo = new THREE.SphereGeometry(0.058, 8, 6);

  const thighGeo = new THREE.CylinderGeometry(0.096, 0.078, 0.34, 10);
  thighGeo.translate(0, -0.17, 0);
  const shinGeo = new THREE.CylinderGeometry(0.076, 0.058, 0.35, 10);
  shinGeo.translate(0, -0.175, 0);
  const kneeGeo = new THREE.SphereGeometry(0.074, 8, 6);

  cachedCharGeos = {
    torsoGeo,
    neckGeo: new THREE.CylinderGeometry(0.07, 0.085, 0.14, 8),
    skullGeo: new THREE.SphereGeometry(0.185, 16, 14),
    noseGeo: new THREE.ConeGeometry(0.028, 0.065, 6),
    earGeo,
    hairGeo: new THREE.SphereGeometry(0.193, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    lensGeo: new THREE.BoxGeometry(0.088, 0.044, 0.028),
    bridgeGeo: new THREE.BoxGeometry(0.04, 0.014, 0.024),
    capCrownGeo: new THREE.CylinderGeometry(0.205, 0.188, 0.095, 12),
    capVisorGeo: new THREE.BoxGeometry(0.21, 0.024, 0.16),
    upperArmGeo,
    forearmGeo,
    elbowGeo,
    handGeo: new THREE.SphereGeometry(0.054, 8, 6),
    thighGeo,
    shinGeo,
    kneeGeo,
    shoeSoleGeo: new THREE.BoxGeometry(0.16, 0.05, 0.26),
    shoeUpperGeo: new THREE.BoxGeometry(0.15, 0.07, 0.23),
    shadowGeo: new THREE.CircleGeometry(0.55, 12),
    teaCupGeo: new THREE.CylinderGeometry(0.036, 0.028, 0.09, 8),
    eyeScleraGeo: new THREE.SphereGeometry(0.024, 8, 6),
    eyeIrisGeo: new THREE.SphereGeometry(0.015, 8, 6),
    browGeo: new THREE.BoxGeometry(0.052, 0.013, 0.018),
    mouthGeo: new THREE.BoxGeometry(0.068, 0.014, 0.016),
    hairTuftGeo: new THREE.SphereGeometry(0.075, 8, 6),
    backpackGeo: new THREE.BoxGeometry(0.28, 0.34, 0.14),
    strapGeo: new THREE.BoxGeometry(0.045, 0.42, 0.34),
  };
  return cachedCharGeos;
}

function getCharVariantMats(variant: CharacterVariant, anisotropy: number): CharVariantMats {
  const existing = cachedCharMats.get(variant);
  if (existing) return existing;

  const tex = createCharacterTextures(variant, anisotropy);
  const sleeveHexMap: Record<CharacterVariant, number> = {
    player: 0x2f5233,
    bakkal: 0xb91c1c,
    manav: 0x15803d,
    kunefeci: 0xf1f5f9,
    tamirci: 0x1e293b,
    citizen_warm: 0x9a3412,
    citizen_cool: 0x0f766e,
    citizen_olive: 0x4d7c0f,
    citizen_burgundy: 0x881337,
    citizen_woman_1: 0x7c3aed,
    citizen_woman_2: 0xbe185d,
    polis: 0x0f294a,
    trafik_polisi: 0x0f294a,
  };
  const skinHexMap: Record<CharacterVariant, number> = {
    player: 0xe0aa7e,
    bakkal: 0xd29368,
    manav: 0xcfa07a,
    kunefeci: 0xd6996e,
    tamirci: 0xc78a60,
    citizen_warm: 0xdeb089,
    citizen_cool: 0xd8a278,
    citizen_olive: 0xd69d72,
    citizen_burgundy: 0xe0b48d,
    citizen_woman_1: 0xe6b89c,
    citizen_woman_2: 0xdfae8e,
    polis: 0xd99e73,
    trafik_polisi: 0xd49a70,
  };

  const mats: CharVariantMats = {
    torsoMat: new THREE.MeshStandardMaterial({ map: tex.torsoTex, roughness: 0.74, metalness: 0.04, envMapIntensity: 0.4 }),
    sleeveMat: new THREE.MeshStandardMaterial({ color: sleeveHexMap[variant], roughness: 0.74, metalness: 0.04, envMapIntensity: 0.4 }),
    pantsMat: new THREE.MeshStandardMaterial({ map: tex.legsTex, roughness: 0.84, metalness: 0.02, envMapIntensity: 0.35 }),
    headMat: new THREE.MeshStandardMaterial({ map: tex.headTex, roughness: 0.56, metalness: 0.0, envMapIntensity: 0.45 }),
    skinMat: new THREE.MeshStandardMaterial({ color: skinHexMap[variant], roughness: 0.56, envMapIntensity: 0.45 }),
    hairMat: new THREE.MeshStandardMaterial({
      color:
        variant === 'player'
          ? 0x362318
          : variant === 'citizen_woman_1'
          ? 0x4a2511
          : variant === 'citizen_woman_2'
          ? 0x1e1b4b
          : variant === 'manav' || variant === 'bakkal'
          ? 0x2c2623
          : 0x1b1613,
      roughness: 0.84,
      envMapIntensity: 0.3,
    }),
    soleMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, envMapIntensity: 0.45 }),
    shoeUpperMat: new THREE.MeshStandardMaterial({
      color:
        variant === 'player'
          ? 0x78350f
          : variant === 'citizen_woman_1' || variant === 'citizen_woman_2'
          ? 0x831843
          : variant === 'polis' || variant === 'trafik_polisi'
          ? 0x111827
          : 0x334155,
      roughness: 0.44,
      metalness: 0.08,
      envMapIntensity: 0.65,
    }),
    glassesMat: new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.1, metalness: 0.88, envMapIntensity: 1.25 }),
    capMat: new THREE.MeshStandardMaterial({
      color: variant === 'trafik_polisi' ? 0xf8fafc : 0x0f294a,
      roughness: 0.48,
      envMapIntensity: 0.45,
    }),
    capVisorMat: new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.22, envMapIntensity: 0.9 }),
    eyeScleraMat: new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.25, envMapIntensity: 0.4 }),
    eyeIrisMat: new THREE.MeshStandardMaterial({ color: variant === 'player' ? 0x3f2310 : 0x18120e, roughness: 0.2, envMapIntensity: 0.5 }),
    mouthMat: new THREE.MeshStandardMaterial({ color: 0x8b453a, roughness: 0.65, envMapIntensity: 0.35 }),
    packMat: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.74, envMapIntensity: 0.4 }),
  };
  cachedCharMats.set(variant, mats);
  return mats;
}

export function createPlayerModel(
  shadowTex: THREE.Texture,
  variant: CharacterVariant = 'player',
  anisotropy = 1,
  castShadows = true
): PlayerRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const geos = getSharedCharGeos();
  const mats = getCharVariantMats(variant, anisotropy);

  const torso = new THREE.Mesh(geos.torsoGeo, mats.torsoMat);
  torso.scale.set(1.06, 1.0, 0.74);
  torso.position.y = 1.08;
  bodyGroup.add(torso);

  const neck = new THREE.Mesh(geos.neckGeo, mats.skinMat);
  neck.position.set(0, 1.44, 0);
  bodyGroup.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  const skull = new THREE.Mesh(geos.skullGeo, mats.headMat);
  skull.scale.set(0.96, 1.06, 1.0);
  head.add(skull);

  const nose = new THREE.Mesh(geos.noseGeo, mats.skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, -0.01, 0.185);
  head.add(nose);

  const leftEar = new THREE.Mesh(geos.earGeo, mats.skinMat);
  leftEar.position.set(-0.175, -0.01, 0);
  const rightEar = new THREE.Mesh(geos.earGeo, mats.skinMat);
  rightEar.position.set(0.175, -0.01, 0);
  head.add(leftEar, rightEar);

  const hairTop = new THREE.Mesh(geos.hairGeo, mats.hairMat);
  hairTop.scale.set(0.98, 1.05, 1.02);
  hairTop.position.set(0, 0.035, -0.015);
  head.add(hairTop);

  // Expressive 3D Eyes, Eyebrows & Warm Mouth
  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(geos.eyeScleraGeo, mats.eyeScleraMat);
    sclera.scale.set(1.15, 0.85, 0.65);
    sclera.position.set(sx * 0.062, 0.024, 0.168);

    const iris = new THREE.Mesh(geos.eyeIrisGeo, mats.eyeIrisMat);
    iris.position.set(sx * 0.062, 0.024, 0.178);

    const brow = new THREE.Mesh(geos.browGeo, mats.hairMat);
    brow.position.set(sx * 0.062, 0.064, 0.168);
    brow.rotation.z = sx * -0.1;
    head.add(sclera, iris, brow);
  }
  const mouth = new THREE.Mesh(geos.mouthGeo, mats.mouthMat);
  mouth.position.set(0, -0.068, 0.165);
  head.add(mouth);

  if (variant === 'player') {
    // Maceracı Mert's styled front hair quiff & explorer backpack + crossbody strap
    const tuftL = new THREE.Mesh(geos.hairTuftGeo, mats.hairMat);
    tuftL.scale.set(1.3, 0.65, 1.1);
    tuftL.position.set(0.02, 0.165, 0.085);
    tuftL.rotation.x = -0.25;
    head.add(tuftL);

    const pack = new THREE.Mesh(geos.backpackGeo, mats.packMat);
    pack.position.set(0, 0.05, -0.27);
    const strap = new THREE.Mesh(geos.strapGeo, mats.packMat);
    strap.position.set(0.11, 0.05, 0);
    strap.rotation.z = 0.28;
    torso.add(pack, strap);
  } else if (variant === 'citizen_woman_1' || variant === 'citizen_woman_2') {
    // Graceful long hair / headscarf drape at back & sides of neck for female citizens
    const backHair = new THREE.Mesh(geos.backpackGeo, mats.hairMat);
    backHair.scale.set(1.15, 0.95, 0.75);
    backHair.position.set(0, -0.05, -0.15);
    head.add(backHair);
  } else if (variant === 'polis' || variant === 'trafik_polisi') {
    const capCrown = new THREE.Mesh(geos.capCrownGeo, mats.capMat);
    capCrown.position.set(0, 0.155, 0.01);
    const capVisor = new THREE.Mesh(geos.capVisorGeo, mats.capVisorMat);
    capVisor.position.set(0, 0.115, 0.16);
    capVisor.rotation.x = 0.14;
    head.add(capCrown, capVisor);
  }
  bodyGroup.add(head);

  const buildArm = (side: -1 | 1): { upper: THREE.Mesh; forearmGroup: THREE.Group } => {
    const upper = new THREE.Mesh(geos.upperArmGeo, mats.sleeveMat);
    upper.position.set(side * 0.33, 1.34, 0);

    const shoulderCap = new THREE.Mesh(geos.elbowGeo, mats.sleeveMat);
    upper.add(shoulderCap);

    const forearmGroup = new THREE.Group();
    forearmGroup.position.set(0, -0.23, 0);
    const elbowCap = new THREE.Mesh(geos.elbowGeo, mats.sleeveMat);
    const forearmMesh = new THREE.Mesh(geos.forearmGeo, mats.sleeveMat);
    const hand = new THREE.Mesh(geos.handGeo, mats.skinMat);
    hand.scale.set(0.9, 1.25, 0.85);
    hand.position.set(0, -0.24, 0.01);
    forearmGroup.add(elbowCap, forearmMesh, hand);
    upper.add(forearmGroup);
    return { upper, forearmGroup };
  };
  const leftArmRig = buildArm(-1);
  const rightArmRig = buildArm(1);
  const leftArm = leftArmRig.upper;
  const rightArm = rightArmRig.upper;
  const leftForearm = leftArmRig.forearmGroup;
  const rightForearm = rightArmRig.forearmGroup;
  bodyGroup.add(leftArm, rightArm);

  const buildLeg = (side: -1 | 1): { thigh: THREE.Mesh; shinGroup: THREE.Group } => {
    const thigh = new THREE.Mesh(geos.thighGeo, mats.pantsMat);
    thigh.position.set(side * 0.125, 0.78, 0);

    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.33, 0);
    const kneeCap = new THREE.Mesh(geos.kneeGeo, mats.pantsMat);
    const shinMesh = new THREE.Mesh(geos.shinGeo, mats.pantsMat);
    const shoeSole = new THREE.Mesh(geos.shoeSoleGeo, mats.soleMat);
    shoeSole.position.set(0, -0.41, 0.04);
    const shoeUpper = new THREE.Mesh(geos.shoeUpperGeo, mats.shoeUpperMat);
    shoeUpper.position.set(0, -0.36, 0.03);
    shinGroup.add(kneeCap, shinMesh, shoeSole, shoeUpper);
    thigh.add(shinGroup);
    return { thigh, shinGroup };
  };
  const leftLegRig = buildLeg(-1);
  const rightLegRig = buildLeg(1);
  const leftLeg = leftLegRig.thigh;
  const rightLeg = rightLegRig.thigh;
  const leftShin = leftLegRig.shinGroup;
  const rightShin = rightLegRig.shinGroup;
  bodyGroup.add(leftLeg, rightLeg);

  bodyGroup.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = castShadows;
      m.receiveShadow = true;
    }
  });

  if (!cachedCharShadowMat) {
    cachedCharShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });
  }
  const shadowDisc = new THREE.Mesh(geos.shadowGeo, cachedCharShadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.098;
  shadowDisc.renderOrder = 3;
  group.add(shadowDisc);

  return {
    group,
    bodyGroup,
    torso,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    head,
    shadowDisc,
  };
}

function buildSculptedCarGeometry(spec: VehicleSpec): THREE.BufferGeometry {
  const halfL = spec.length * 0.5;
  const isVan = spec.kind === 'dolmus' || spec.kind === 'ambulans' || spec.kind === 'itfaiye';
  const isSport = spec.kind === 'turbo';
  const w = spec.width * 0.88; // extrusion width (bevels add ~0.16)

  const shape = new THREE.Shape();
  const frontX = halfL;
  const rearX = -halfL;
  const wheelR = 0.42;
  const frontAxle = spec.length * 0.32;
  const rearAxle = -spec.length * 0.32;

  // Lower chassis up to beltline so upper greenhouse/cabin is open with transparent glass & visible driver!
  shape.moveTo(rearX + 0.08, 0.28);
  shape.lineTo(rearAxle - wheelR, 0.28);
  shape.absarc(rearAxle, 0.34, wheelR, Math.PI, 0, true);
  shape.lineTo(frontAxle - wheelR, 0.28);
  shape.absarc(frontAxle, 0.34, wheelR, Math.PI, 0, true);
  shape.lineTo(frontX - 0.1, 0.28);

  if (isVan) {
    shape.lineTo(frontX, 0.52);
    shape.lineTo(frontX - 0.14, 0.98);
    shape.lineTo(frontX - 0.35, 1.04); // van beltline
    shape.lineTo(rearX + 0.06, 1.04);
    shape.lineTo(rearX, 0.46);
  } else if (isSport) {
    shape.lineTo(frontX, 0.46);
    shape.lineTo(frontX - 0.18, 0.74);
    shape.lineTo(frontX - 1.15, 0.84); // sleek low hood
    shape.lineTo(rearX + 0.18, 0.86); // beltline through cabin waist
    shape.lineTo(rearX, 0.82);
    shape.lineTo(rearX, 0.42);
  } else {
    // Classic sporty sedan beltline (Şahin / Taksi / Polis)
    shape.lineTo(frontX, 0.5);
    shape.lineTo(frontX - 0.12, 0.82);
    shape.lineTo(frontX - 1.08, 0.88); // crisp hood
    shape.lineTo(rearX + 0.05, 0.88); // beltline & trunk deck
    shape.lineTo(rearX, 0.44);
  }
  shape.closePath();

  const rawGeo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: w,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 3,
  });

  rawGeo.translate(0, 0, -w * 0.5);
  rawGeo.rotateY(-Math.PI / 2);

  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const maxH = isVan ? 1.15 : 1.0;
  const fullW = spec.width;

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    cb.subVectors(c, b);
    ab.subVectors(a, b);
    cb.cross(ab).normalize();

    const isSideFace = Math.abs(cb.x) > 0.55;
    const flipSideU = isSideFace && cb.x > 0;
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const vx = pos.getX(idx);
      const vy = pos.getY(idx);
      const vz = pos.getZ(idx);
      const rawU = THREE.MathUtils.clamp((vz + halfL) / spec.length, 0.005, 0.995);
      const u = flipSideU ? 1 - rawU : rawU;
      const v = isSideFace
        ? THREE.MathUtils.clamp((vy / maxH) * 0.44, 0.01, 0.48)
        : THREE.MathUtils.clamp(0.51 + ((vx + fullW * 0.5) / fullW) * 0.48, 0.51, 0.99);
      uv.setXY(idx, u, v);
    }
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

interface VehicleKindCache {
  bodyGeo: THREE.BufferGeometry;
  bodyMat: THREE.Material;
  roofMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  plateMat: THREE.MeshBasicMaterial;
  specialTexMat?: THREE.Material;
}

const cachedVehicleKinds = new Map<string, VehicleKindCache>();
let sharedVehicleGlassMat: THREE.MeshStandardMaterial | null = null;
let sharedVehicleChromeMat: THREE.MeshStandardMaterial | null = null;
let sharedVehicleTireMat: THREE.MeshStandardMaterial | null = null;
let sharedVehicleCaliperMat: THREE.MeshStandardMaterial | null = null;
let sharedVehicleHeadLightMat: THREE.MeshStandardMaterial | null = null;
let sharedVehicleTailLightMat: THREE.MeshStandardMaterial | null = null;
let sharedVehicleWellMat: THREE.MeshStandardMaterial | null = null;
let sharedCabinInteriorMat: THREE.MeshStandardMaterial | null = null;
let sharedDriverSkinMat: THREE.MeshStandardMaterial | null = null;
let sharedDriverHairMat: THREE.MeshStandardMaterial | null = null;
let sharedDriverCivTorsoMat: THREE.MeshStandardMaterial | null = null;
let sharedDriverCopTorsoMat: THREE.MeshStandardMaterial | null = null;
let sharedDriverPlayerTorsoMat: THREE.MeshStandardMaterial | null = null;
let sharedWheelGeos: {
  tireGeo: THREE.BufferGeometry;
  rimGeo: THREE.BufferGeometry;
  spokeGeo: THREE.BufferGeometry;
  wellGeo: THREE.BufferGeometry;
  hubGeo: THREE.BufferGeometry;
  plateGeo: THREE.BufferGeometry;
} | null = null;

function getSharedVehicleMats(anisotropy: number) {
  if (!sharedVehicleGlassMat) {
    sharedVehicleGlassMat = new THREE.MeshStandardMaterial({
      color: 0xbfe4ff,
      map: createCarGlassTexture(anisotropy),
      roughness: 0.06,
      metalness: 0.52,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    sharedVehicleChromeMat = new THREE.MeshStandardMaterial({
      color: 0xe6edf5,
      roughness: 0.14,
      metalness: 0.94,
      envMapIntensity: 1.35,
    });
    sharedVehicleTireMat = new THREE.MeshStandardMaterial({
      color: 0x16161a,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.35,
    });
    sharedVehicleCaliperMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.32,
      metalness: 0.42,
      envMapIntensity: 0.8,
    });
    sharedVehicleHeadLightMat = new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffe49e,
      emissiveIntensity: 1.0,
      roughness: 0.14,
      envMapIntensity: 1.0,
    });
    sharedVehicleTailLightMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      envMapIntensity: 0.9,
    });
    sharedVehicleWellMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.95, envMapIntensity: 0.2 });
    sharedCabinInteriorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, envMapIntensity: 0.3 });
    sharedDriverSkinMat = new THREE.MeshStandardMaterial({ color: 0xd99e73, roughness: 0.56, envMapIntensity: 0.45 });
    sharedDriverHairMat = new THREE.MeshStandardMaterial({ color: 0x1b1613, roughness: 0.84, envMapIntensity: 0.3 });
    sharedDriverCivTorsoMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, envMapIntensity: 0.4 });
    sharedDriverCopTorsoMat = new THREE.MeshStandardMaterial({ color: 0x0f294a, roughness: 0.65, envMapIntensity: 0.45 });
    sharedDriverPlayerTorsoMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.68, envMapIntensity: 0.45 });

    const tireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.27, 0.36, 0.06);
    const wellGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12, 1, false, 0, Math.PI);
    wellGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.28, 8);
    hubGeo.rotateZ(Math.PI / 2);
    const plateGeo = new THREE.PlaneGeometry(0.66, 0.16);
    sharedWheelGeos = { tireGeo, rimGeo, spokeGeo, wellGeo, hubGeo, plateGeo };
  }
  return {
    glassMat: sharedVehicleGlassMat,
    chromeMat: sharedVehicleChromeMat!,
    tireMat: sharedVehicleTireMat!,
    caliperMat: sharedVehicleCaliperMat!,
    headLightMat: sharedVehicleHeadLightMat!,
    tailLightMat: sharedVehicleTailLightMat!,
    wellMat: sharedVehicleWellMat!,
    interiorMat: sharedCabinInteriorMat!,
    driverSkinMat: sharedDriverSkinMat!,
    driverHairMat: sharedDriverHairMat!,
    driverCivTorsoMat: sharedDriverCivTorsoMat!,
    driverCopTorsoMat: sharedDriverCopTorsoMat!,
    driverPlayerTorsoMat: sharedDriverPlayerTorsoMat!,
    geos: sharedWheelGeos!,
  };
}

export function setVehicleDriverMode(rig: VehicleRig, mode: VehicleDriverMode) {
  if (mode === 'none') {
    rig.driverGroup.visible = false;
    return;
  }
  rig.driverGroup.visible = true;
  rig.driverCap.visible = mode === 'police';
  rig.driverGlasses.visible = mode === 'player';
  if (mode === 'police') {
    rig.driverTorso.material = sharedDriverCopTorsoMat!;
  } else if (mode === 'player') {
    rig.driverTorso.material = sharedDriverPlayerTorsoMat!;
  } else {
    rig.driverTorso.material = sharedDriverCivTorsoMat!;
  }
}

export function createVehicleModel(
  spec: VehicleSpec,
  anisotropy: number,
  shadowTex: THREE.Texture,
  isSoftwareGl: boolean,
  isMobileDevice = false
): VehicleRig {
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  const proceduralBodyGroup = new THREE.Group();
  chassisGroup.add(proceduralBodyGroup);
  group.add(chassisGroup);

  const shared = getSharedVehicleMats(anisotropy);
  const useLightweightPaint = isSoftwareGl || isMobileDevice;
  const cacheKey = `${spec.kind}_${useLightweightPaint ? 'lite' : 'hw'}`;
  let kindCache = cachedVehicleKinds.get(cacheKey);
  if (!kindCache) {
    const liveryTex = createCarLiveryTexture(spec.kind, anisotropy);
    const bodyMat = useLightweightPaint
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: liveryTex,
          roughness: 0.2,
          metalness: 0.34,
          envMapIntensity: 1.2,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: liveryTex,
          roughness: 0.18,
          metalness: 0.28,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.25,
        });
    const roofHex =
      spec.kind === 'polis' || spec.kind === 'trafik_polisi' || spec.kind === 'dolmus' || spec.kind === 'ambulans'
        ? 0xf8fafc
        : spec.kind === 'itfaiye'
        ? 0xb91c1c
        : spec.kind === 'turbo'
        ? 0x18181b
        : spec.bodyColor;
    const roofMat = useLightweightPaint
      ? new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.2, metalness: 0.3, envMapIntensity: 1.2 })
      : new THREE.MeshPhysicalMaterial({
          color: roofHex,
          roughness: 0.18,
          metalness: 0.28,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.25,
        });
    const trimMat = new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      roughness: 0.58,
      metalness: 0.22,
      envMapIntensity: 0.6,
    });
    const plateMat = new THREE.MeshBasicMaterial({ map: createPlateTexture(spec.plate, anisotropy) });
    let specialTexMat: THREE.Material | undefined;
    if (spec.kind === 'taksi') {
      specialTexMat = new THREE.MeshStandardMaterial({
        map: createSignTexture('TAKSİ 31', '#facc15', '#111827', anisotropy),
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
      });
    } else if (spec.kind === 'dolmus') {
      specialTexMat = new THREE.MeshBasicMaterial({
        map: createSignTexture('ANTAKYA - HARBİYE', '#0f172a', '#fde047', anisotropy),
      });
    }
    kindCache = {
      bodyGeo: buildSculptedCarGeometry(spec),
      bodyMat,
      roofMat,
      trimMat,
      plateMat,
      specialTexMat,
    };
    cachedVehicleKinds.set(cacheKey, kindCache);
  }

  const w = spec.width;
  const l = spec.length;
  const isVan = spec.kind === 'dolmus' || spec.kind === 'ambulans' || spec.kind === 'itfaiye';
  const isSport = spec.kind === 'turbo';
  const isPolice = spec.kind === 'polis' || spec.kind === 'trafik_polisi';
  const isEmergency = isPolice || spec.kind === 'ambulans' || spec.kind === 'itfaiye';

  // 1. Sculpted Lower Chassis Body (up to beltline)
  const bodyMesh = new THREE.Mesh(kindCache.bodyGeo, kindCache.bodyMat);
  proceduralBodyGroup.add(bodyMesh);

  // 1b. Cabin Interior Tub, Seats, Dashboard & Steering Wheel (visible through glass!)
  const seatZ = isVan ? l * 0.2 : 0.05;
  const rearSeatZ = isVan ? -0.55 : -0.78;
  const cabinDash = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.22, 0.34), shared.interiorMat);
  cabinDash.position.set(0, isVan ? 1.06 : 0.92, seatZ + 0.56);
  proceduralBodyGroup.add(cabinDash);

  // Steering column + wheel on Turkish left-hand-drive side (+X when facing +Z)
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 14), shared.tireMat);
  wheelRing.position.set(0.34, isVan ? 1.18 : 1.02, seatZ + 0.38);
  wheelRing.rotation.x = 0.42;
  proceduralBodyGroup.add(wheelRing);

  for (const sx of [-0.34, 0.34]) {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.14), shared.interiorMat);
    seatBack.position.set(sx, isVan ? 1.08 : 0.95, seatZ - 0.16);
    seatBack.rotation.x = -0.14;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.1), shared.interiorMat);
    headrest.position.set(sx, isVan ? 1.4 : 1.26, seatZ - 0.2);
    proceduralBodyGroup.add(seatBack, headrest);
  }
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.44, 0.16), shared.interiorMat);
  rearBench.position.set(0, isVan ? 1.06 : 0.92, rearSeatZ);
  proceduralBodyGroup.add(rearBench);

  // 1c. Visible 3D Seated Driver inside the cabin!
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0.34, isVan ? 0.92 : 0.78, seatZ);
  const driverTorso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.22), shared.driverCivTorsoMat);
  driverTorso.position.set(0, 0.22, 0);
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), shared.driverSkinMat);
  driverHead.position.set(0, 0.54, 0.02);
  const driverHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.152, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    shared.driverHairMat
  );
  driverHair.position.set(0, 0.56, 0.01);

  // Driver arms reaching forward onto steering wheel
  for (const armSide of [-1, 1]) {
    const dArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.34), shared.driverSkinMat);
    dArm.position.set(armSide * 0.17, 0.32, 0.2);
    dArm.rotation.x = 0.25;
    dArm.rotation.y = -armSide * 0.22;
    driverGroup.add(dArm);
  }

  const driverCap = new THREE.Group();
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.08, 10), shared.driverCopTorsoMat);
  capCrown.position.set(0, 0.66, 0.02);
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.12), shared.tireMat);
  capVisor.position.set(0, 0.62, 0.13);
  driverCap.add(capCrown, capVisor);
  driverCap.visible = false;

  const driverGlasses = new THREE.Group();
  const glBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.03), shared.tireMat);
  glBar.position.set(0, 0.55, 0.155);
  driverGlasses.add(glBar);
  driverGlasses.visible = false;

  driverGroup.add(driverTorso, driverHead, driverHair, driverCap, driverGlasses);
  proceduralBodyGroup.add(driverGroup);

  // 1d. Sculpted Roof Canopy & Cabin Pillars
  const roofY = isVan ? 1.75 : isSport ? 1.33 : 1.42;
  const roofLen = isVan ? l * 0.78 : isSport ? l * 0.38 : l * 0.42;
  const roofZ = isVan ? -0.05 : isSport ? -0.18 : -0.16;
  const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.08, roofLen), kindCache.roofMat);
  roofPanel.position.set(0, roofY, roofZ);
  proceduralBodyGroup.add(roofPanel);

  // Slim A-pillars & C-pillars connecting beltline to roof
  const pillarGeo = new THREE.BoxGeometry(0.08, isVan ? 0.74 : 0.64, 0.09);
  for (const side of [-1, 1]) {
    const px = side * (w * 0.41);
    const aPillar = new THREE.Mesh(pillarGeo, kindCache.trimMat);
    aPillar.position.set(px, isVan ? 1.38 : 1.15, roofZ + roofLen * 0.5 + (isVan ? 0.12 : 0.24));
    aPillar.rotation.x = isVan ? -0.32 : -0.68;
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, isVan ? 0.7 : 0.54, 0.09), kindCache.trimMat);
    bPillar.position.set(px, isVan ? 1.38 : 1.14, roofZ - 0.05);
    const cPillar = new THREE.Mesh(pillarGeo, kindCache.trimMat);
    cPillar.position.set(px, isVan ? 1.38 : 1.15, roofZ - roofLen * 0.5 - (isVan ? 0.08 : 0.2));
    cPillar.rotation.x = isVan ? 0.15 : 0.64;
    proceduralBodyGroup.add(aPillar, bPillar, cPillar);
  }

  // 2. Semi-Transparent Raked Front & Rear Windshields + Side Windows
  const wsWidth = w * 0.78;
  if (isVan) {
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(wsWidth, 0.76), shared.glassMat);
    frontGlass.position.set(0, 1.4, l * 0.5 - 0.25);
    frontGlass.rotation.x = -0.45;
    proceduralBodyGroup.add(frontGlass);
  } else {
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(wsWidth, 0.74), shared.glassMat);
    frontGlass.position.set(0, isSport ? 1.12 : 1.19, roofZ + roofLen * 0.5 + 0.25);
    frontGlass.rotation.x = -0.82;
    proceduralBodyGroup.add(frontGlass);

    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(wsWidth * 0.92, 0.68), shared.glassMat);
    rearGlass.position.set(0, isSport ? 1.13 : 1.19, roofZ - roofLen * 0.5 - 0.22);
    rearGlass.rotation.order = 'YXZ';
    rearGlass.rotation.set(-0.78, Math.PI, 0);
    proceduralBodyGroup.add(rearGlass);
  }

  const sideWinLen = isVan ? l * 0.72 : l * 0.42;
  const sideWinH = isVan ? 0.58 : 0.42;
  const sideWinY = isVan ? 1.38 : isSport ? 1.1 : 1.16;
  const sideWinZ = isVan ? -0.04 : roofZ;
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(sideWinLen, sideWinH), shared.glassMat);
    sw.position.set(side * (w * 0.42), sideWinY, sideWinZ);
    sw.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    proceduralBodyGroup.add(sw);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.14), kindCache.trimMat);
    mirror.position.set(side * (w * 0.54), isVan ? 1.08 : 0.95, l * 0.5 - 1.25);
    proceduralBodyGroup.add(mirror);
  }

  // 3. Sculpted Bumpers, Grille, Exhausts & Lights
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.16, 0.18), kindCache.trimMat);
  frontLip.position.set(0, 0.32, l * 0.5 + 0.05);
  proceduralBodyGroup.add(frontLip);

  const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.18, 0.18), kindCache.trimMat);
  rearDiffuser.position.set(0, 0.32, -l * 0.5 - 0.05);
  proceduralBodyGroup.add(rearDiffuser);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.18, 0.08), shared.chromeMat);
  grille.position.set(0, 0.54, l * 0.5 + 0.04);
  proceduralBodyGroup.add(grille);

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), shared.headLightMat);
    hl.position.set(side * (w * 0.32), 0.58, l * 0.5 + 0.03);
    proceduralBodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), shared.tailLightMat);
    tl.position.set(side * (w * 0.32), 0.6, -l * 0.5 - 0.03);
    proceduralBodyGroup.add(tl);
  }

  // 4. Turkish 31 Hatay License Plates (Front & Rear)
  const frontPlate = new THREE.Mesh(shared.geos.plateGeo, kindCache.plateMat);
  frontPlate.position.set(0, 0.34, l * 0.5 + 0.15);
  proceduralBodyGroup.add(frontPlate);

  const rearPlate = new THREE.Mesh(shared.geos.plateGeo, kindCache.plateMat);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, 0.34, -l * 0.5 - 0.15);
  proceduralBodyGroup.add(rearPlate);

  // 5. Roof Accents & Type-Specific Details (Multi-LED Çakar Lightbars + Ambulans & İtfaiye Superstructures)
  let redBeacon: THREE.Mesh | undefined;
  let blueBeacon: THREE.Mesh | undefined;
  let whiteBeacon: THREE.Mesh | undefined;
  let redGlow: THREE.Mesh | undefined;
  let blueGlow: THREE.Mesh | undefined;
  let whiteGlow: THREE.Mesh | undefined;
  let beaconMount: THREE.Group | undefined;

  if (spec.kind === 'taksi' && kindCache.specialTexMat) {
    const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.28), kindCache.specialTexMat);
    taxiSign.position.set(0, 1.56, -0.15);
    proceduralBodyGroup.add(taxiSign);
  } else if (spec.kind === 'dolmus' && kindCache.specialTexMat) {
    const destBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.22), kindCache.specialTexMat);
    destBoard.position.set(0, 1.68, l * 0.5 - 0.28);
    proceduralBodyGroup.add(destBoard);
  } else if (spec.kind === 'turbo') {
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.07, 0.34), kindCache.trimMat);
    spoilerWing.position.set(0, 1.12, -l * 0.42);
    proceduralBodyGroup.add(spoilerWing);
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.16), kindCache.trimMat);
      strut.position.set(side * (w * 0.28), 0.98, -l * 0.42);
      proceduralBodyGroup.add(strut);
    }
  } else if (spec.kind === 'sahin') {
    const hoodScoop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.38), kindCache.trimMat);
    hoodScoop.position.set(0, 0.9, l * 0.22);
    proceduralBodyGroup.add(hoodScoop);

    const rearLip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.07, 0.22), kindCache.trimMat);
    rearLip.position.set(0, 0.96, -l * 0.44);
    proceduralBodyGroup.add(rearLip);
  }

  if (spec.kind === 'ambulans') {
    // Tall enclosed medical patient box behind driver cab + 112 red stripe & crescent
    const medBox = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.94, 1.38, l * 0.56),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.12 })
    );
    medBox.position.set(0, 1.68, -l * 0.18);
    const medStripe = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.955, 0.24, l * 0.565),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
    );
    medStripe.position.set(0, 1.48, -l * 0.18);
    const ambBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.3),
      new THREE.MeshBasicMaterial({ map: createSignTexture('112 ACİL AMBULANS', '#ffffff', '#dc2626', anisotropy) })
    );
    ambBoard.position.set(0, 1.98, l * 0.105);
    proceduralBodyGroup.add(medBox, medStripe, ambBoard);
  } else if (spec.kind === 'itfaiye') {
    // Heavy-duty fire engine water tank superstructure + extendable silver aluminum roof ladder + hose shutters
    const tankBox = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.94, 1.46, l * 0.6),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.22 })
    );
    tankBox.position.set(0, 1.72, -l * 0.17);
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.65 });
    for (const sx of [-w * 0.475, w * 0.475]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, l * 0.42), shutterMat);
      shutter.position.set(sx, 1.56, -l * 0.16);
      proceduralBodyGroup.add(shutter);
    }
    const ladderGroup = new THREE.Group();
    ladderGroup.position.set(0, 2.54, -l * 0.18);
    for (const rx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, l * 0.64), shutterMat);
      rail.position.x = rx;
      ladderGroup.add(rail);
    }
    for (let r = -l * 0.28; r <= l * 0.28; r += 0.44) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.06), shutterMat);
      rung.position.z = r;
      ladderGroup.add(rung);
    }
    const fireSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.3),
      new THREE.MeshBasicMaterial({ map: createSignTexture('HATAY İTFAİYESİ 110', '#facc15', '#991b1b', anisotropy) })
    );
    fireSign.position.set(0, 2.02, l * 0.135);
    proceduralBodyGroup.add(tankBox, ladderGroup, fireSign);
  }

  if (isEmergency) {
    const barY = spec.kind === 'ambulans' ? 2.42 : spec.kind === 'itfaiye' ? 2.02 : 1.51;
    const barZ = spec.kind === 'itfaiye' ? l * 0.32 : spec.kind === 'ambulans' ? l * 0.28 : -0.16;
    const barW = w * 0.78;
    beaconMount = new THREE.Group();
    beaconMount.position.set(0, barY, barZ);

    // Sleek dark aerodynamic aluminum çakar bar housing + mounting feet
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(barW, 0.075, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.72 })
    );
    beaconMount.add(housing);
    for (const fx of [-barW * 0.42, barW * 0.42]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.22), shared.chromeMat);
      foot.position.set(fx, -0.055, 0);
      beaconMount.add(foot);
    }

    const redColor = spec.kind === 'itfaiye' ? 0xef4444 : 0xef4444;
    const blueColor = spec.kind === 'itfaiye' ? 0xf59e0b : 0x3b82f6;

    // Left 3-LED Red Çakar Module
    const redMat = new THREE.MeshStandardMaterial({
      color: redColor,
      emissive: redColor,
      emissiveIntensity: 0.35,
      roughness: 0.18,
    });
    redBeacon = new THREE.Mesh(new THREE.BoxGeometry(barW * 0.34, 0.11, 0.24), redMat);
    redBeacon.position.set(-barW * 0.3, 0.065, 0);
    beaconMount.add(redBeacon);

    // Center High-Intensity White Strobe LED
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xffffff,
      emissiveIntensity: 0.2,
      roughness: 0.12,
    });
    whiteBeacon = new THREE.Mesh(new THREE.BoxGeometry(barW * 0.18, 0.11, 0.24), whiteMat);
    whiteBeacon.position.set(0, 0.065, 0);
    beaconMount.add(whiteBeacon);

    // Right 3-LED Blue (or Amber for fire engine) Çakar Module
    const blueMat = new THREE.MeshStandardMaterial({
      color: blueColor,
      emissive: blueColor,
      emissiveIntensity: 0.35,
      roughness: 0.18,
    });
    blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(barW * 0.34, 0.11, 0.24), blueMat);
    blueBeacon.position.set(barW * 0.3, 0.065, 0);
    beaconMount.add(blueBeacon);

    // Additive Halo Glow Sprites (visible day & night when çakar flashes)
    const haloGeo = new THREE.SphereGeometry(0.42, 8, 6);
    redGlow = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({
        color: redColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    redGlow.position.set(-barW * 0.3, 0.08, 0);
    redGlow.visible = false;

    whiteGlow = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    whiteGlow.position.set(0, 0.08, 0);
    whiteGlow.visible = false;

    blueGlow = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({
        color: blueColor,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    blueGlow.position.set(barW * 0.3, 0.08, 0);
    blueGlow.visible = false;

    beaconMount.add(redGlow, whiteGlow, blueGlow);
    chassisGroup.add(beaconMount);
  }

  // 6. 4 Sculpted Alloy Wheels + Red Brake Calipers + Recessed Wheel Wells (Shared Geometries!)
  const wheels: THREE.Group[] = [];
  const wheelPositions: [number, number, number][] = [
    [-w * 0.46, 0.35, l * 0.32],
    [w * 0.46, 0.35, l * 0.32],
    [-w * 0.46, 0.35, -l * 0.32],
    [w * 0.46, 0.35, -l * 0.32],
  ];

  for (const [wx, wy, wz] of wheelPositions) {
    const well = new THREE.Mesh(shared.geos.wellGeo, shared.wellMat);
    well.position.set(wx * 0.9, wy + 0.02, wz);
    proceduralBodyGroup.add(well);

    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(shared.geos.tireGeo, shared.tireMat);
    const rim = new THREE.Mesh(shared.geos.rimGeo, shared.chromeMat);
    const spoke1 = new THREE.Mesh(shared.geos.spokeGeo, kindCache.trimMat);
    const spoke2 = new THREE.Mesh(shared.geos.spokeGeo, kindCache.trimMat);
    spoke2.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(shared.geos.hubGeo, shared.caliperMat);
    wGroup.add(tire, rim, spoke1, spoke2, hub);
    group.add(wGroup);
    wheels.push(wGroup);
  }

  // 7. Night Headlight Ground Pools (toggled on at dusk/night)
  const headlightBeams = new THREE.Group();
  const beamGeo = new THREE.ConeGeometry(1.45, 9.5, 10, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(side * (w * 0.32), 0.38, l * 0.5 + 4.6);
    headlightBeams.add(beam);
  }
  headlightBeams.visible = false;
  chassisGroup.add(headlightBeams);

  if (!isSoftwareGl) {
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    roofPanel.castShadow = true;
    roofPanel.receiveShadow = true;
    if (!isMobileDevice) {
      for (const wg of wheels) {
        wg.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) c.castShadow = true;
        });
      }
    }
  }

  // 8. Contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.45, l * 1.28),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.62, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  group.add(shadowDisc);

  return {
    group,
    chassisGroup,
    proceduralBodyGroup,
    beaconMount,
    wheels,
    driverGroup,
    driverTorso,
    driverCap,
    driverGlasses,
    headlightBeams,
    redBeacon,
    blueBeacon,
    whiteBeacon,
    redGlow,
    blueGlow,
    whiteGlow,
    shadowDisc,
  };
}

// Shared architectural materials for balconies, shutters, rooftop water tanks, solar heaters & satellite dishes
let sharedArchMats: {
  concreteMat: THREE.MeshStandardMaterial;
  railingMat: THREE.MeshStandardMaterial;
  shutterMat: THREE.MeshStandardMaterial;
  flowerBoxMat: THREE.MeshStandardMaterial;
  flowerRedMat: THREE.MeshStandardMaterial;
  flowerGreenMat: THREE.MeshStandardMaterial;
  tankWhiteMat: THREE.MeshStandardMaterial;
  tankBlueMat: THREE.MeshStandardMaterial;
  solarPanelMat: THREE.MeshStandardMaterial;
  steelFrameMat: THREE.MeshStandardMaterial;
  dishWhiteMat: THREE.MeshStandardMaterial;
  acUnitMat: THREE.MeshStandardMaterial;
  terraceTileMat: THREE.MeshStandardMaterial;
} | null = null;

function mergeNonIndexedGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIdx = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  for (const g of nonIdx) {
    totalVerts += g.attributes.position.count;
  }
  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);
  const hasUv = nonIdx.every((g) => Boolean(g.attributes.uv));
  const uvArr = hasUv ? new Float32Array(totalVerts * 2) : null;

  let vOffset = 0;
  for (const g of nonIdx) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    posArr.set(pos.array as Float32Array, vOffset * 3);
    if (norm) {
      normArr.set(norm.array as Float32Array, vOffset * 3);
    }
    if (uvArr && g.attributes.uv) {
      uvArr.set(g.attributes.uv.array as Float32Array, vOffset * 2);
    }
    vOffset += pos.count;
  }

  for (let i = 0; i < geos.length; i++) {
    if (nonIdx[i] !== geos[i]) nonIdx[i].dispose();
    geos[i].dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  if (uvArr) {
    merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  }
  merged.computeBoundingSphere();
  return merged;
}

function getSharedArchMats() {
  if (sharedArchMats) return sharedArchMats;
  sharedArchMats = {
    concreteMat: new THREE.MeshStandardMaterial({ color: 0xf1ebe2, roughness: 0.82, envMapIntensity: 0.4 }),
    railingMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.68, envMapIntensity: 0.9 }),
    shutterMat: new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.62, envMapIntensity: 0.45 }),
    flowerBoxMat: new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8, envMapIntensity: 0.35 }),
    flowerRedMat: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.68, envMapIntensity: 0.4 }),
    flowerGreenMat: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.76, envMapIntensity: 0.38 }),
    tankWhiteMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.1, envMapIntensity: 0.6 }),
    tankBlueMat: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.34, metalness: 0.1, envMapIntensity: 0.6 }),
    solarPanelMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.16, metalness: 0.6, envMapIntensity: 1.15 }),
    steelFrameMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.72, envMapIntensity: 0.95 }),
    dishWhiteMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.25, envMapIntensity: 0.65, side: THREE.DoubleSide }),
    acUnitMat: new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.48, envMapIntensity: 0.5 }),
    terraceTileMat: new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.84, envMapIntensity: 0.38 }),
  };
  return sharedArchMats;
}

function addSatelliteDish(parent: THREE.Group, x: number, y: number, z: number, yaw: number) {
  const m = getSharedArchMats();
  const dishGrp = new THREE.Group();
  dishGrp.position.set(x, y, z);
  dishGrp.rotation.y = yaw;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 6), m.steelFrameMat);
  mast.position.y = 0.42;
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.38),
    m.dishWhiteMat
  );
  dish.position.set(0, 0.92, 0.08);
  dish.rotation.x = 0.92;
  const lnbArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 5), m.railingMat);
  lnbArm.position.set(0, 0.88, 0.32);
  lnbArm.rotation.x = 0.4;
  dishGrp.add(mast, dish, lnbArm);
  parent.add(dishGrp);
}

function addRooftopWaterTank(parent: THREE.Group, x: number, y: number, z: number, blue: boolean) {
  const m = getSharedArchMats();
  const tGrp = new THREE.Group();
  tGrp.position.set(x, y, z);
  // Steel stand legs
  for (const [lx, lz] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), m.steelFrameMat);
    leg.position.set(lx, 0.35, lz);
    tGrp.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.15), m.steelFrameMat);
  deck.position.y = 0.72;
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.35, 12),
    blue ? m.tankBlueMat : m.tankWhiteMat
  );
  tank.position.y = 1.42;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 8), m.railingMat);
  lid.position.y = 2.14;
  tGrp.add(deck, tank, lid);
  parent.add(tGrp);
}

function addSolarWaterHeater(parent: THREE.Group, x: number, y: number, z: number) {
  const m = getSharedArchMats();
  const sGrp = new THREE.Group();
  sGrp.position.set(x, y, z);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 0.08), m.steelFrameMat);
  frame.position.set(0, 0.55, -0.45);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 0.08), m.solarPanelMat);
  panel.position.set(0, 0.62, 0.1);
  panel.rotation.x = -0.58;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.7, 10), m.tankWhiteMat);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0, 1.18, -0.45);
  sGrp.add(frame, panel, boiler);
  parent.add(sGrp);
}

interface SharedWorldBuildingMats {
  windowMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  modernFrameMat: THREE.MeshStandardMaterial;
  modernRoofMat: THREE.MeshStandardMaterial;
  stoneWallBump: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  modernGlassMats: Map<number, THREE.MeshStandardMaterial>;
  wallMats: Map<number, THREE.MeshStandardMaterial>;
  roofMats: Map<number, THREE.MeshStandardMaterial>;
}

function createBuildingMesh(
  b: BuildingCollider,
  anisotropy: number,
  stoneTexCache: Map<number, THREE.CanvasTexture>,
  sharedMats: SharedWorldBuildingMats
): THREE.Group {
  const group = new THREE.Group();
  if (b.visualOnly) {
    return group;
  }
  const baseY = getGroundHeight(b.x, b.z);
  group.position.set(b.x, baseY, b.z);

  if (b.kind === 'rock') {
    const rockMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.94, flatShading: true });
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(b.w * 0.56, 1), rockMat);
    main.scale.set(1, b.h / (b.w * 0.65), b.d / b.w);
    main.position.y = b.h * 0.35;
    group.add(main);
    return group;
  }

  if (b.kind === 'monument') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.55 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, 1.2, b.d), marbleMat);
    base.position.y = 0.6;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.6, 1.6, b.d * 0.6), marbleMat);
    tier.position.y = 2.0;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 11, 10),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.85, roughness: 0.2 })
    );
    pole.position.y = 7.5;
    group.add(base, tier, pole);
    return group;
  }

  const arch = getSharedArchMats();
  const windowMat = sharedMats.windowMat;
  const woodMat = sharedMats.woodMat;

  // MODERN SKYSCRAPERS & PLAZAS (Curtain-wall glass towers + crowns + lobby canopies)
  if (b.kind === 'modern_tower' || b.kind === 'modern_plaza') {
    if (!sharedMats.modernGlassMats.has(b.color)) {
      const hex = `#${b.color.toString(16).padStart(6, '0')}`;
      const glassTex = createModernGlassTexture(anisotropy, hex);
      sharedMats.modernGlassMats.set(
        b.color,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: glassTex,
          emissive: 0xffe4a0,
          emissiveMap: glassTex,
          emissiveIntensity: 0.22,
          roughness: 0.13,
          metalness: 0.68,
          envMapIntensity: 1.35,
        })
      );
    }
    const glassFacadeMat = sharedMats.modernGlassMats.get(b.color)!;
    const isTower = b.kind === 'modern_tower';
    const podiumH = isTower ? 4.4 : 3.8;

    // Ground lobby stone/aluminum podium + glass entrance canopy
    const podium = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, podiumH, b.d + 0.6), sharedMats.modernFrameMat);
    podium.position.y = podiumH * 0.5;
    group.add(podium);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.65, 0.25, 2.2), arch.railingMat);
    canopy.position.set(0, 3.6, b.d * 0.5 + 1.1);
    group.add(canopy);

    // Main reflective curtain-wall tower core
    const upperH = Math.max(6, b.h - podiumH);
    const towerCore = new THREE.Mesh(new THREE.BoxGeometry(b.w, upperH, b.d), glassFacadeMat);
    towerCore.position.y = podiumH + upperH * 0.5;
    group.add(towerCore);

    // Vertical architectural corner fins
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, b.h, 0.45), sharedMats.modernFrameMat);
        fin.position.set(sx * (b.w * 0.5), b.h * 0.5, sz * (b.d * 0.5));
        group.add(fin);
      }
    }

    // Stepped upper crown / mechanical penthouse + rooftop antenna/beacon
    if (!sharedMats.roofMats.has(b.roofColor)) {
      sharedMats.roofMats.set(
        b.roofColor,
        new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.35, metalness: 0.5 })
      );
    }
    const crownMat = sharedMats.roofMats.get(b.roofColor)!;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.78, isTower ? 2.6 : 1.5, b.d * 0.78), crownMat);
    crown.position.y = b.h + (isTower ? 1.3 : 0.75);
    group.add(crown);

    if (isTower) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 4.5, 6), arch.steelFrameMat);
      spire.position.y = b.h + 4.8;
      group.add(spire);
    }

    if (b.label) {
      const signTex = createSignTexture(b.label, '#0f172a', '#38bdf8', anisotropy);
      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(b.w * 0.8, 9.5), 1.4),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signBoard.position.set(0, podiumH + 0.4, b.d * 0.5 + 0.35);
      group.add(signBoard);
    }
    podium.castShadow = true;
    podium.receiveShadow = true;
    towerCore.castShadow = true;
    towerCore.receiveShadow = true;
    crown.castShadow = true;
    return group;
  }

  if (!stoneTexCache.has(b.color)) {
    const hex = `#${b.color.toString(16).padStart(6, '0')}`;
    stoneTexCache.set(b.color, createStoneWallTexture(anisotropy, hex));
  }
  if (!sharedMats.wallMats.has(b.color)) {
    sharedMats.wallMats.set(
      b.color,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: stoneTexCache.get(b.color)!,
        bumpMap: sharedMats.stoneWallBump,
        bumpScale: 0.055,
        roughness: 0.82,
        metalness: 0.04,
        envMapIntensity: 0.42,
      })
    );
  }
  if (!sharedMats.roofMats.has(b.roofColor)) {
    sharedMats.roofMats.set(
      b.roofColor,
      new THREE.MeshStandardMaterial({
        color: b.roofColor,
        roughness: 0.72,
        metalness: 0.08,
        envMapIntensity: 0.45,
      })
    );
  }

  const wallMat = sharedMats.wallMats.get(b.color)!;
  const roofMat = sharedMats.roofMats.get(b.roofColor)!;
  const isOuterBlock = b.id.startsWith('city_blk_');

  // 1. Main colorful facade + stone plinth base trim
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
  body.position.y = b.h * 0.5;
  group.add(body);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.18, 0.85, b.d + 0.18), arch.concreteMat);
  plinth.position.y = 0.42;
  group.add(plinth);

  const stories = Math.max(1, Math.round(b.h / 3.4));
  for (let s = 1; s < stories; s++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.22, 0.18, b.d + 0.22), arch.concreteMat);
    band.position.y = s * (b.h / stories);
    group.add(band);
  }

  // 2. Roof Architecture: Apartments get Hatay Roof Terraces + Water Tanks + Solar Heaters + Satellite Dishes!
  if (b.kind === 'house') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.32, b.d + 0.5), arch.concreteMat);
    slab.position.y = b.h + 0.16;
    group.add(slab);

    const terraceFloor = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.5, 0.08, b.d - 0.5), arch.terraceTileMat);
    terraceFloor.position.y = b.h + 0.34;
    group.add(terraceFloor);

    const paraH = 0.82;
    const paraY = b.h + 0.32 + paraH * 0.5;
    for (const sz of [-1, 1]) {
      const pZ = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.36, paraH, 0.26), arch.concreteMat);
      pZ.position.set(0, paraY, sz * (b.d * 0.5 + 0.06));
      group.add(pZ);
    }
    for (const sx of [-1, 1]) {
      const pX = new THREE.Mesh(new THREE.BoxGeometry(0.26, paraH, b.d + 0.36), arch.concreteMat);
      pX.position.set(sx * (b.w * 0.5 + 0.06), paraY, 0);
      group.add(pX);
    }

    const roofY = b.h + 0.36;
    const stairCabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.4), wallMat);
    stairCabin.position.set(-b.w * 0.22, roofY + 1.1, -b.d * 0.2);
    const stairRoof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 2.7), roofMat);
    stairRoof.position.set(-b.w * 0.22, roofY + 2.25, -b.d * 0.2);
    group.add(stairCabin, stairRoof);

    addRooftopWaterTank(group, b.w * 0.28, roofY, -b.d * 0.25, Math.abs(Math.round(b.x)) % 2 === 0);
    addSolarWaterHeater(group, -b.w * 0.24, roofY, b.d * 0.24);
    addSatelliteDish(group, b.w * 0.42, roofY + 0.65, b.d * 0.42, -0.5);

    if (!isOuterBlock) {
      const pergX = b.w * 0.22;
      const pergZ = b.d * 0.18;
      for (const [px, pz] of [
        [-1.5, -1.2],
        [1.5, -1.2],
        [-1.5, 1.2],
        [1.5, 1.2],
      ]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.14), woodMat);
        post.position.set(pergX + px, roofY + 1.05, pergZ + pz);
        group.add(post);
      }
      for (let s = -1.2; s <= 1.2; s += 0.6) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 0.22), woodMat);
        slat.position.set(pergX, roofY + 2.12, pergZ + s);
        group.add(slat);
      }
      addSatelliteDish(group, -b.w * 0.42, roofY + 0.65, -b.d * 0.42, 2.1);
    }

    // Protruding Balconies + Corner Balconies
    for (let floor = 1; floor < stories; floor++) {
      const fy = floor * (b.h / stories) - 0.1;

      for (const zDir of [-1, 1]) {
        const balW = Math.min(b.w * 0.46, 5.2);
        const balD = 1.15;
        const balZ = zDir * (b.d * 0.5 + balD * 0.48);
        const balX = (floor % 2 === 0 ? 1 : -1) * (b.w * 0.2);

        const bSlab = new THREE.Mesh(new THREE.BoxGeometry(balW, 0.18, balD), arch.concreteMat);
        bSlab.position.set(balX, fy, balZ);
        group.add(bSlab);

        const railFront = new THREE.Mesh(new THREE.BoxGeometry(balW, 0.85, 0.08), arch.railingMat);
        railFront.position.set(balX, fy + 0.48, balZ + zDir * (balD * 0.46));
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, balD), arch.railingMat);
        railL.position.set(balX - balW * 0.48, fy + 0.48, balZ);
        const railR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, balD), arch.railingMat);
        railR.position.set(balX + balW * 0.48, fy + 0.48, balZ);
        group.add(railFront, railL, railR);

        const balDoor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.14), windowMat);
        balDoor.position.set(balX, fy + 1.05, zDir * (b.d * 0.5 + 0.03));
        group.add(balDoor);

        if (!isOuterBlock) {
          const planter = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.26), arch.flowerBoxMat);
          planter.position.set(balX, fy + 0.94, balZ + zDir * (balD * 0.46));
          const foliage = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.24), arch.flowerGreenMat);
          foliage.position.set(balX, fy + 1.12, balZ + zDir * (balD * 0.46));
          const blooms = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.2), arch.flowerRedMat);
          blooms.position.set(balX, fy + 1.22, balZ + zDir * (balD * 0.46));
          group.add(planter, foliage, blooms);
        }
      }

      for (const xDir of [-1, 1]) {
        const sideBalW = 1.05;
        const sideBalD = Math.min(b.d * 0.42, 4.4);
        const sideBalX = xDir * (b.w * 0.5 + sideBalW * 0.46);
        const sideBalZ = (floor % 2 === 0 ? -1 : 1) * (b.d * 0.2);

        const sbSlab = new THREE.Mesh(new THREE.BoxGeometry(sideBalW, 0.18, sideBalD), arch.concreteMat);
        sbSlab.position.set(sideBalX, fy, sideBalZ);
        group.add(sbSlab);

        const sbRailOut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, sideBalD), arch.railingMat);
        sbRailOut.position.set(sideBalX + xDir * (sideBalW * 0.46), fy + 0.48, sideBalZ);
        group.add(sbRailOut);

        if (!isOuterBlock) {
          const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.72), arch.acUnitMat);
          acUnit.position.set(xDir * (b.w * 0.5 + 0.16), fy + 1.3, -sideBalZ);
          group.add(acUnit);
        }
      }
    }
  } else if (b.kind === 'sanayi') {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.55, b.d + 0.8), roofMat);
    roof.position.y = b.h + 0.27;
    group.add(roof);
    addRooftopWaterTank(group, b.w * 0.25, b.h + 0.55, 0, true);
    addSatelliteDish(group, -b.w * 0.3, b.h + 0.55, 0, 0.4);
  } else {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.72, 2.3, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = b.h + 1.15;
    group.add(roof);
    addSatelliteDish(group, b.w * 0.36, b.h, -b.d * 0.36, 0.7);
  }

  if (b.kind === 'carsi') {
    const cumba = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.5, b.h * 0.36, 1.1), woodMat);
    cumba.position.set(0, b.h * 0.68, b.d * 0.5 + 0.45);
    group.add(cumba);
    const cumbaWin = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.36, b.h * 0.18, 0.12), windowMat);
    cumbaWin.position.set(0, b.h * 0.7, b.d * 0.5 + 0.98);
    group.add(cumbaWin);
  }

  if (b.label) {
    if (b.kind === 'house') {
      const aptTex = createSignTexture(b.label, '#f5ebd6', '#1e293b', anisotropy);
      const aptMat = new THREE.MeshBasicMaterial({
        map: aptTex,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const topPlaque = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(b.w * 0.68, 6.8), 1.15), aptMat);
      topPlaque.position.set(0, b.h - 0.75, b.d * 0.5 + 0.14);
      group.add(topPlaque);

      if (!isOuterBlock) {
        const entryPlaque = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(b.w * 0.52, 5.2), 0.95), aptMat);
        entryPlaque.position.set(0, 3.2, b.d * 0.5 + 0.14);
        const backTopPlaque = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(b.w * 0.68, 6.8), 1.15), aptMat);
        backTopPlaque.rotation.y = Math.PI;
        backTopPlaque.position.set(0, b.h - 0.75, -b.d * 0.5 - 0.14);
        group.add(entryPlaque, backTopPlaque);
      }
    } else {
      const awningColor =
        b.kind === 'kunefeci'
          ? 0xc92a2a
          : b.kind === 'sanayi'
          ? 0xd97706
          : b.id === 'antakya_karakolu'
          ? 0x1e3a8a
          : 0x1d4ed8;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.82, 0.35, 1.8),
        new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.65 })
      );
      awning.position.set(0, 3.2, b.d * 0.5 + 0.85);
      awning.rotation.x = 0.2;
      group.add(awning);

      const signBg =
        b.kind === 'kunefeci'
          ? '#991b1b'
          : b.kind === 'sanayi'
          ? '#1e293b'
          : b.id === 'antakya_karakolu'
          ? '#1e3a8a'
          : '#14532d';
      const signTex = createSignTexture(b.label, signBg, '#fef08a', anisotropy);
      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(b.w * 0.86, 1.45),
        new THREE.MeshBasicMaterial({
          map: signTex,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      signBoard.position.set(0, 4.45, b.d * 0.5 + 0.14);
      group.add(signBoard);
    }
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.7, 0.25), woodMat);
  door.position.set(0, 1.35, b.d * 0.5 + 0.08);
  group.add(door);

  const addWindowWithShutters = (wx: number, wy: number, wz: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.48, 0.14), arch.concreteMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.26, 0.18), windowMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.28), arch.concreteMat);
    sill.position.y = -0.74;
    wg.add(frame, glass, sill);
    if (!isOuterBlock) {
      const shL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.32, 0.12), arch.shutterMat);
      shL.position.set(-0.76, 0, 0.04);
      const shR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.32, 0.12), arch.shutterMat);
      shR.position.set(0.76, 0, 0.04);
      wg.add(shL, shR);
    }
    group.add(wg);
  };

  for (let floor = 0; floor < stories; floor++) {
    const wy = floor === 0 ? 1.85 : floor * (b.h / stories) + 1.55;
    if (wy > b.h - 0.8) continue;

    for (const side of [-1, 1]) {
      addWindowWithShutters(side * (b.w * 0.29), wy, b.d * 0.5 + 0.085, 0);
      addWindowWithShutters(side * (b.w * 0.29), wy, -b.d * 0.5 - 0.085, Math.PI);
    }
    for (const side of [-1, 1]) {
      addWindowWithShutters(b.w * 0.5 + 0.085, wy, side * (b.d * 0.27), Math.PI * 0.5);
      addWindowWithShutters(-b.w * 0.5 - 0.085, wy, side * (b.d * 0.27), -Math.PI * 0.5);
    }
  }

  body.castShadow = true;
  body.receiveShadow = true;
  return group;
}

interface BrandTextures {
  sariyer: THREE.CanvasTexture;
  uludag: THREE.CanvasTexture;
  bakkalShelf: THREE.CanvasTexture;
  butcherShowcase: THREE.CanvasTexture;
  marketAisle: THREE.CanvasTexture;
  posCheckout: THREE.CanvasTexture;
  homeTv: THREE.CanvasTexture;
  crates: THREE.CanvasTexture[];
}

function buildEnterableShopMesh(
  shop: EnterableShopDef,
  anisotropy: number,
  stoneTexCache: Map<number, THREE.CanvasTexture>,
  brands: BrandTextures,
  sharedMats: SharedWorldBuildingMats
): { group: THREE.Group; tvScreenMesh?: THREE.Mesh } {
  const group = new THREE.Group();
  const baseY = getGroundHeight(shop.x, shop.z);
  group.position.set(shop.x, baseY, shop.z);

  if (!stoneTexCache.has(shop.wallColor)) {
    const hex = `#${shop.wallColor.toString(16).padStart(6, '0')}`;
    stoneTexCache.set(shop.wallColor, createStoneWallTexture(anisotropy, hex));
  }
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneTexCache.get(shop.wallColor)!,
    bumpMap: sharedMats.stoneWallBump,
    bumpScale: 0.055,
    roughness: 0.82,
    metalness: 0.04,
    envMapIntensity: 0.42,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: shop.roofColor, roughness: 0.72, envMapIntensity: 0.45 });
  const floorMat = new THREE.MeshStandardMaterial({ color: shop.floorColor, roughness: 0.84, envMapIntensity: 0.4 });
  const woodMat = sharedMats.woodMat;
  const shopGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const t = 0.65;
  const hw = shop.w * 0.5;
  const hd = shop.d * 0.5;
  const sideWing = Math.max(1.2, (shop.w - shop.doorWidth) * 0.5);
  const doorH = 3.35;
  const doorSignZ = shop.facing === 'south' ? hd : -hd;
  const frontDir = shop.facing === 'south' ? 1 : -1;
  let tvScreenMesh: THREE.Mesh | undefined;

  // 1. Interior Walkable Tiled Floor & Ceiling Roof
  const floor = new THREE.Mesh(new THREE.BoxGeometry(shop.w, 0.12, shop.d), floorMat);
  floor.position.y = 0.06;
  group.add(floor);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(shop.w + 0.8, 0.5, shop.d + 0.8), roofMat);
  roof.position.y = shop.h + 0.25;
  group.add(roof);

  // 2. Perimeter Walls (with transparent showcase window wings for Kasap, Marketler & Home!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(shop.w, shop.h, t), wallMat);
  backWall.position.set(0, shop.h * 0.5, -frontDir * (hd - t * 0.5));
  group.add(backWall);

  const hasShowcaseFront =
    shop.kind === 'kasap' ||
    shop.kind === 'bim' ||
    shop.kind === 'sok' ||
    shop.kind === 'a101' ||
    shop.kind === 'migros' ||
    shop.kind === 'home';

  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(t, shop.h, shop.d), wallMat);
    sideWall.position.set(sx * (hw - t * 0.5), shop.h * 0.5, 0);
    group.add(sideWall);

    if (hasShowcaseFront) {
      // Lower stone sill + upper transom + crystal-clear glass showcase pane so interior & meat fridge are visible outside!
      const sill = new THREE.Mesh(new THREE.BoxGeometry(sideWing, 0.85, t), wallMat);
      sill.position.set(sx * (hw - sideWing * 0.5), 0.425, frontDir * (hd - t * 0.5));
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(sideWing, shop.h - 3.2, t), wallMat);
      topBar.position.set(sx * (hw - sideWing * 0.5), 3.2 + (shop.h - 3.2) * 0.5, frontDir * (hd - t * 0.5));
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(sideWing - 0.1, 2.35), shopGlassMat);
      glassPane.position.set(sx * (hw - sideWing * 0.5), 2.02, frontDir * (hd - t * 0.5));
      if (frontDir < 0) glassPane.rotation.y = Math.PI;
      group.add(sill, topBar, glassPane);
    } else {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(sideWing, shop.h, t), wallMat);
      wing.position.set(sx * (hw - sideWing * 0.5), shop.h * 0.5, frontDir * (hd - t * 0.5));
      group.add(wing);
    }
  }

  const transomH = shop.h - doorH;
  if (transomH > 0.2) {
    const transom = new THREE.Mesh(new THREE.BoxGeometry(shop.doorWidth, transomH, t), wallMat);
    transom.position.set(0, doorH + transomH * 0.5, frontDir * (hd - t * 0.5));
    group.add(transom);
  }

  // 3. Exterior Awning + Authentic Branded Signboard
  const awningColorMap: Record<EnterableShopDef['kind'], number> = {
    bakkal: 0xc8102e,
    manav: 0x15803d,
    kasap: 0x991b1b,
    kunefeci: 0x991b1b,
    tamirhane: 0x1e293b,
    bim: 0x1d4ed8,
    sok: 0xeab308,
    a101: 0x0284c7,
    migros: 0xea580c,
    home: 0x9b4d2b,
  };
  const signBgMap: Record<EnterableShopDef['kind'], string> = {
    bakkal: '#b91c1c',
    manav: '#14532d',
    kasap: '#7f1d1d',
    kunefeci: '#991b1b',
    tamirhane: '#0f172a',
    bim: '#1e3a8a',
    sok: '#eab308',
    a101: '#0284c7',
    migros: '#ea580c',
    home: '#78350f',
  };
  const signFg = shop.kind === 'sok' ? '#0f172a' : shop.kind === 'bim' ? '#ffffff' : '#fef08a';

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(shop.w * 0.88, 0.32, 1.85),
    new THREE.MeshStandardMaterial({ color: awningColorMap[shop.kind], roughness: 0.6 })
  );
  awning.position.set(0, doorH + 0.15, doorSignZ + frontDir * 0.9);
  awning.rotation.x = frontDir * 0.18;
  group.add(awning);

  const signTex = createSignTexture(shop.signLabel, signBgMap[shop.kind], signFg, anisotropy);
  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(shop.w * 0.9, 1.35), new THREE.MeshBasicMaterial({ map: signTex }));
  signBoard.position.set(0, shop.h - 0.55, doorSignZ + frontDir * 0.08);
  if (frontDir < 0) signBoard.rotation.y = Math.PI;
  group.add(signBoard);

  // 4. Rich Walk-In Interiors (Butcher Showcase, Market Aisles & POS Kasa, Bakkal Fridges, Manav, Home!)
  if (shop.kind === 'bakkal') {
    const sariyerFridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.35, 0.9),
      new THREE.MeshStandardMaterial({ map: brands.sariyer, emissive: 0x330808, emissiveIntensity: 0.45, roughness: 0.25 })
    );
    sariyerFridge.position.set(-2.5, 1.25, -frontDir * (hd - 1.3));
    group.add(sariyerFridge);

    const uludagFridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.35, 0.9),
      new THREE.MeshStandardMaterial({ map: brands.uludag, emissive: 0x062915, emissiveIntensity: 0.45, roughness: 0.25 })
    );
    uludagFridge.position.set(-0.7, 1.25, -frontDir * (hd - 1.3));
    group.add(uludagFridge);

    const shelfMat = new THREE.MeshStandardMaterial({ map: brands.bakkalShelf, roughness: 0.65 });
    const backShelf = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.6), shelfMat);
    backShelf.position.set(2.5, 1.15, -frontDir * (hd - 1.1));
    group.add(backShelf);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.05, 0.95), woodMat);
    counter.position.set(2.6, 0.58, -frontDir * 1.1);
    group.add(counter);

    const outdoorCooler = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 1.85, 0.8),
      new THREE.MeshStandardMaterial({ map: brands.sariyer, emissive: 0x450a0a, emissiveIntensity: 0.4 })
    );
    outdoorCooler.position.set(-hw + 1.4, 0.95, doorSignZ + frontDir * 1.1);
    group.add(outdoorCooler);
  } else if (shop.kind === 'manav') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.0, 0.9), woodMat);
    counter.position.set(0, 0.56, -frontDir * (hd - 2.2));
    group.add(counter);

    const insideXs = [-3.8, -2.05, 2.05, 3.8];
    const outsideXs = [-4.25, -2.65, 2.65, 4.25];
    for (let i = 0; i < 4; i++) {
      const crateMat = new THREE.MeshStandardMaterial({ map: brands.crates[i % brands.crates.length], roughness: 0.78 });
      const insideCrate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 1.05), crateMat);
      insideCrate.position.set(insideXs[i], 0.5, 0);
      insideCrate.rotation.x = frontDir * 0.2;
      group.add(insideCrate);

      const outsideCrate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 1.05), crateMat);
      outsideCrate.position.set(outsideXs[i], 0.48, doorSignZ + frontDir * 1.15);
      outsideCrate.rotation.x = frontDir * 0.22;
      group.add(outsideCrate);
    }
  } else if (shop.kind === 'kasap') {
    // Illuminated Refrigerated Glass Meat Showcase right behind the transparent front window!
    const showcaseMat = new THREE.MeshStandardMaterial({
      map: brands.butcherShowcase,
      emissive: 0xffffff,
      emissiveMap: brands.butcherShowcase,
      emissiveIntensity: 0.65,
      roughness: 0.18,
    });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });

    // Front window display meat cabinet (clearly visible from sidewalk through glass pane!)
    const windowMeatCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.75, 1.05), steelMat);
    windowMeatCab.position.set(-2.8, 0.92, frontDir * (hd - 1.55));
    const frontGlassDisplay = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.35), showcaseMat);
    frontGlassDisplay.position.set(-2.8, 1.08, frontDir * (hd - 1.01));
    if (frontDir < 0) frontGlassDisplay.rotation.y = Math.PI;
    group.add(windowMeatCab, frontGlassDisplay);

    // Main interior butcher counter + meat showcase facing customer
    const mainCab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.65, 1.15), steelMat);
    mainCab.position.set(1.2, 0.86, -frontDir * (hd - 2.3));
    const innerDisplay = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.35), showcaseMat);
    innerDisplay.position.set(1.2, 1.0, -frontDir * (hd - 1.71));
    if (frontDir < 0) innerDisplay.rotation.y = Math.PI;
    group.add(mainCab, innerDisplay);

    // Butcher chopping block & hanging sucuk rail on back wall
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 0.9), woodMat);
    block.position.set(-2.6, 0.5, -frontDir * (hd - 1.8));
    const backFridge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 0.65), showcaseMat);
    backFridge.position.set(1.2, 1.35, -frontDir * (hd - 1.05));
    group.add(block, backFridge);
  } else if (shop.kind === 'bim' || shop.kind === 'sok' || shop.kind === 'a101' || shop.kind === 'migros') {
    const aisleMat = new THREE.MeshStandardMaterial({ map: brands.marketAisle, roughness: 0.55 });
    const posMat = new THREE.MeshStandardMaterial({
      map: brands.posCheckout,
      emissive: 0x22c55e,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });

    // Chilled drink & dairy fridges along back wall
    const fridgeSariyer = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.45, 0.85),
      new THREE.MeshStandardMaterial({ map: brands.sariyer, emissive: 0x330808, emissiveIntensity: 0.45 })
    );
    fridgeSariyer.position.set(-hw + 2.4, 1.25, -frontDir * (hd - 1.25));
    const fridgeUludag = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.45, 0.85),
      new THREE.MeshStandardMaterial({ map: brands.uludag, emissive: 0x062915, emissiveIntensity: 0.45 })
    );
    fridgeUludag.position.set(-hw + 4.7, 1.25, -frontDir * (hd - 1.25));
    const dairyShelf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.3, 0.75), aisleMat);
    dairyShelf.position.set(hw - 3.6, 1.2, -frontDir * (hd - 1.2));
    group.add(fridgeSariyer, fridgeUludag, dairyShelf);

    // Center Double-Sided Supermarket Gondola Aisles (leaving wide walking corridors!)
    for (const ax of [-2.4, 2.6]) {
      const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, shop.d * 0.42), aisleMat);
      gondola.position.set(ax, 0.96, -frontDir * 0.3);
      group.add(gondola);
    }

    // POS Barcode Checkout Register ("Kasa") near right front corridor
    const kasaDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 1.05), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
    kasaDesk.position.set(hw - 2.6, 0.54, frontDir * (hd - 2.1));
    const posTerminal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.45), posMat);
    posTerminal.position.set(hw - 2.4, 1.32, frontDir * (hd - 2.1));
    group.add(kasaDesk, posTerminal);
  } else if (shop.kind === 'home') {
    // Cozy Furnished Living Room + Bedroom inside Kadir'in Evi!
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.92 });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 4.2), rugMat);
    rug.position.set(-2.2, 0.14, 0.5);
    group.add(rug);

    // L-Shaped Sofa + Coffee Table
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 });
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.65, 1.2), sofaMat);
    sofaBase.position.set(-2.4, 0.42, 1.8);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.95, 0.32), sofaMat);
    sofaBack.position.set(-2.4, 0.72, 2.25);
    const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 0.95), woodMat);
    coffeeTbl.position.set(-2.4, 0.32, 0.25);
    group.add(sofaBase, sofaBack, coffeeTbl);

    // Smart TV on console facing the sofa!
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.65), woodMat);
    tvStand.position.set(-2.4, 0.42, -hd + 1.4);
    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 0.14), new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.3 }));
    tvFrame.position.set(-2.4, 1.55, -hd + 1.35);
    const tvScreenMat = new THREE.MeshStandardMaterial({
      map: brands.homeTv,
      emissive: 0xffffff,
      emissiveMap: brands.homeTv,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });
    tvScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.15), tvScreenMat);
    tvScreenMesh.position.set(-2.4, 1.55, -hd + 1.43);
    group.add(tvStand, tvFrame, tvScreenMesh);

    // Bedroom Corner: Double Bed with Headboard, Mattress, Blanket & Pillows
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 3.2), woodMat);
    bedFrame.position.set(hw - 2.3, 0.32, -hd + 2.5);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 0.2), woodMat);
    headboard.position.set(hw - 2.3, 0.75, -hd + 1.0);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 2.9), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
    mattress.position.set(hw - 2.3, 0.68, -hd + 2.5);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.16, 1.85), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.82 }));
    blanket.position.set(hw - 2.3, 0.78, -hd + 3.0);
    const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.55), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
    pillowL.position.set(hw - 2.85, 0.88, -hd + 1.55);
    const pillowR = pillowL.clone();
    pillowR.position.x = hw - 1.75;
    group.add(bedFrame, headboard, mattress, blanket, pillowL, pillowR);

    // Kitchenette Counter & Refrigerator
    const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.85), woodMat);
    kitchenCounter.position.set(hw - 2.4, 0.56, 1.6);
    const homeFridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.1, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.3 })
    );
    homeFridge.position.set(hw - 1.4, 1.1, 2.8);
    group.add(kitchenCounter, homeFridge);
  } else if (shop.kind === 'kunefeci') {
    const oven = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.6, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 })
    );
    oven.position.set(0, 0.85, -frontDir * (hd - 1.5));
    const ember = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.5, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.4 })
    );
    ember.position.set(0, 0.7, -frontDir * (hd - 2.2));
    group.add(oven, ember);

    const trayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.22 });
    for (const tx of [-3.2, 3.2]) {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 1.2), woodMat);
      tbl.position.set(tx, 0.48, 0.2);
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.08, 16), trayMat);
      tray.position.set(tx, 0.94, 0.2);
      group.add(tbl, tray);
    }
  } else if (shop.kind === 'tamirhane') {
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 });
    for (const px of [-3.4, 3.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), pillarMat);
      post.position.set(px, 1.6, 0);
      group.add(post);
    }
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), tireMat);
      tire.position.set(-5.2, 0.2 + i * 0.28, -2.5);
      group.add(tire);
    }
  }

  floor.receiveShadow = true;
  roof.castShadow = true;
  roof.receiveShadow = true;
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  return { group, tvScreenMesh };
}

function buildMosqueComplexMesh(
  mosque: MosqueDef,
  anisotropy: number,
  sharedMats: SharedWorldBuildingMats
): THREE.Group {
  const group = new THREE.Group();
  const baseGroundY = getGroundHeight(mosque.x, mosque.z);
  group.position.set(mosque.x, baseGroundY, mosque.z);

  const hw = mosque.w * 0.5;
  const hd = mosque.d * 0.5;
  const frontDir = mosque.facing === 'south' ? 1 : -1;
  const doorZ = frontDir * hd;
  const wallT = 0.65;
  const sideWing = Math.max(1.4, (mosque.w - mosque.doorWidth) * 0.5);
  const doorH = 3.9;

  const wallColorHex = `#${mosque.wallColor.toString(16).padStart(6, '0')}`;
  const wallTex = createStoneWallTexture(anisotropy, wallColorHex);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    bumpMap: sharedMats.stoneWallBump,
    bumpScale: 0.055,
    roughness: mosque.style === 'modern_hatay' ? 0.55 : 0.82,
    metalness: 0.04,
    envMapIntensity: 0.42,
  });
  const domeMat = new THREE.MeshStandardMaterial({
    color: mosque.domeColor,
    roughness: mosque.style === 'modern_hatay' ? 0.26 : 0.4,
    metalness: mosque.style === 'modern_hatay' ? 0.52 : 0.35,
    envMapIntensity: 0.95,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65, envMapIntensity: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x713f12,
    emissiveIntensity: 0.25,
    metalness: 0.88,
    roughness: 0.18,
    envMapIntensity: 1.35,
  });
  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.72, envMapIntensity: 0.4 });
  const tileAccent = mosque.style === 'seljuk_stone' ? '#0f766e' : mosque.style === 'ottoman_grand' ? '#0369a1' : '#0284c7';
  const tileTex = createMosqueTileTexture(anisotropy, tileAccent);
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.34, envMapIntensity: 0.65 });
  const carpetHex = `#${mosque.carpetColor.toString(16).padStart(6, '0')}`;
  const carpetTex = createPrayerCarpetTexture(anisotropy, carpetHex);
  const carpetMat = new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.94,
    envMapIntensity: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.34, envMapIntensity: 0.65 });
  const courtyardMat = new THREE.MeshStandardMaterial({
    color: 0xe7dfd0,
    map: createSidewalkTileTexture(anisotropy),
    bumpMap: sharedMats.sidewalkBump,
    bumpScale: 0.026,
    roughness: 0.82,
    envMapIntensity: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // 1. Stone Courtyard Paving (Avlu)
  const courtLen = mosque.d + mosque.courtyardDepth + 3.5;
  const courtCenterZ = frontDir * (mosque.courtyardDepth * 0.45);
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(mosque.w + 9.5, 0.1, courtLen), courtyardMat);
  courtyard.position.set(0, 0.11, courtCenterZ);
  courtyard.receiveShadow = true;
  group.add(courtyard);

  // Courtyard low stone parapet walls
  const lowWallMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.85 });
  for (const sx of [-1, 1]) {
    const borderWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, courtLen), lowWallMat);
    borderWall.position.set(sx * (hw + 4.55), 0.48, courtCenterZ);
    group.add(borderWall);
  }

  // 2. Prayer Hall Floor + Patterned Saf Carpet
  const floor = new THREE.Mesh(new THREE.BoxGeometry(mosque.w, 0.24, mosque.d), marbleMat);
  floor.position.set(0, 0.14, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(mosque.w - 1.6, mosque.d - 1.6), carpetMat);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.275, 0);
  carpet.receiveShadow = true;
  group.add(carpet);

  // 3. Prayer Hall Perimeter Walls (with wide open doorway)
  const qiblaZ = -frontDir * (hd - wallT * 0.5);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(mosque.w, mosque.h, wallT), wallMat);
  backWall.position.set(0, mosque.h * 0.5, qiblaZ);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  for (const sx of [-1, 1]) {
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, mosque.h, mosque.d), wallMat);
    sWall.position.set(sx * (hw - wallT * 0.5), mosque.h * 0.5, 0);
    sWall.castShadow = true;
    sWall.receiveShadow = true;
    group.add(sWall);

    // Tall arched mosque windows on left/right walls
    for (const wz of [-3.2, 0.4, 3.8]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 1.45), sharedMats.windowMat);
      win.position.set(sx * (hw + 0.02), 3.6, wz);
      group.add(win);
      const archCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 0.16, 12),
        trimMat
      );
      archCap.rotation.z = Math.PI * 0.5;
      archCap.position.set(sx * (hw + 0.04), 5.0, wz);
      group.add(archCap);
    }
  }

  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(sideWing, mosque.h, wallT), wallMat);
    wing.position.set(sx * (hw - sideWing * 0.5), mosque.h * 0.5, doorZ - frontDir * wallT * 0.5);
    wing.castShadow = true;
    group.add(wing);

    // Open wooden double doors angled open
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.15, doorH - 0.3, 0.16), walnutMat);
    leaf.position.set(sx * (mosque.doorWidth * 0.5 - 0.25), (doorH - 0.3) * 0.5 + 0.14, doorZ - frontDir * 0.55);
    leaf.rotation.y = sx * frontDir * -1.15;
    group.add(leaf);
  }

  const headerH = mosque.h - doorH;
  const header = new THREE.Mesh(new THREE.BoxGeometry(mosque.doorWidth + 0.4, headerH, wallT), wallMat);
  header.position.set(0, doorH + headerH * 0.5, doorZ - frontDir * wallT * 0.5);
  group.add(header);

  // Carved Mosque Nameplate Sign above portal
  const signTex = createFacilitySignTexture(
    anisotropy,
    mosque.signLabel,
    'CAMİ · NAMAZGAH & ABDESTHANE',
    mosque.style === 'modern_hatay' ? '#0f172a' : '#14532d',
    '#facc15',
    '#ffffff'
  );
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(mosque.w - 1.5, 11.2), 1.15, 0.18),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signBoard.position.set(0, doorH + 0.78, doorZ + frontDir * 0.18);
  group.add(signBoard);

  // 4. Front Son Cemaat Portico / Revak Columns
  const revakZ = doorZ + frontDir * 2.55;
  const colPositions = [-hw + 1.1, -mosque.doorWidth * 0.65, mosque.doorWidth * 0.65, hw - 1.1];
  for (const cx of colPositions) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 12), marbleMat);
    col.position.set(cx, 2.3, revakZ);
    col.castShadow = true;
    group.add(col);
  }
  const revakRoof = new THREE.Mesh(new THREE.BoxGeometry(mosque.w - 0.6, 0.36, 3.1), trimMat);
  revakRoof.position.set(0, 4.65, doorZ + frontDir * 1.45);
  group.add(revakRoof);
  for (let i = 0; i < 3; i++) {
    const smDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      domeMat
    );
    smDome.position.set(-mosque.w * 0.28 + i * mosque.w * 0.28, 4.8, doorZ + frontDir * 1.45);
    group.add(smDome);
  }

  // 5. Roof & Architectural Domes by Style
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(mosque.w + 0.4, 0.45, mosque.d + 0.4), trimMat);
  roofSlab.position.set(0, mosque.h, 0);
  group.add(roofSlab);

  if (mosque.style === 'seljuk_stone') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 2.0, 8), wallMat);
    drum.position.set(0, mosque.h + 1.0, 0);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(4.85, 4.4, 8), domeMat);
    dome.position.set(0, mosque.h + 4.1, 0);
    const alem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.5, 8), goldMat);
    alem.position.set(0, mosque.h + 6.9, 0);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 16, Math.PI * 1.35), goldMat);
    crescent.position.set(0, mosque.h + 7.65, 0);
    crescent.rotation.z = 0.6;
    group.add(drum, dome, alem, crescent);
  } else if (mosque.style === 'ottoman_grand') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 2.2, 20), wallMat);
    drum.position.set(0, mosque.h + 1.1, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(5.75, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      domeMat
    );
    dome.position.set(0, mosque.h + 2.1, 0);
    const alem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 1.8, 8), goldMat);
    alem.position.set(0, mosque.h + 8.6, 0);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 16, Math.PI * 1.4), goldMat);
    crescent.position.set(0, mosque.h + 9.5, 0);
    crescent.rotation.z = 0.55;
    group.add(drum, dome, alem, crescent);

    for (const [hx, hz] of [
      [-6.0, -4.2],
      [6.0, -4.2],
      [-6.0, 4.2],
      [6.0, 4.2],
    ]) {
      const cDome = new THREE.Mesh(
        new THREE.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        domeMat
      );
      cDome.position.set(hx, mosque.h + 0.18, hz);
      group.add(cDome);
    }
  } else {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.2, 1.8, 24), sharedMats.windowMat);
    drum.position.set(0, mosque.h + 0.9, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(5.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      domeMat
    );
    dome.position.set(0, mosque.h + 1.75, 0);
    const alem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.6, 8), goldMat);
    alem.position.set(0, mosque.h + 7.5, 0);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 8, 16, Math.PI * 1.4), goldMat);
    crescent.position.set(0, mosque.h + 8.35, 0);
    crescent.rotation.z = 0.55;
    group.add(drum, dome, alem, crescent);
  }

  // 6. Prayer Hall Interior: Tiled Mihrab, Stepped Minber, Kürsü & Glowing Avize Chandelier
  const mihrabBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.8, 0.68), tileMat);
  mihrabBase.position.set(0, 2.55, qiblaZ + frontDir * 0.5);
  const mihrabFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.1, 0.35), goldMat);
  mihrabFrame.position.set(0, 2.6, qiblaZ + frontDir * 0.25);
  group.add(mihrabFrame, mihrabBase);

  // Minber stepped pulpit right of Mihrab
  for (let step = 0; step < 5; step++) {
    const sMesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45 + step * 0.42, 0.65), walnutMat);
    sMesh.position.set(2.9, 0.35 + step * 0.21, qiblaZ + frontDir * (2.6 - step * 0.52));
    group.add(sMesh);
  }
  const minberCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 6), goldMat);
  minberCanopy.position.set(2.9, 4.15, qiblaZ + frontDir * 0.65);
  group.add(minberCanopy);

  // Vaaz Kürsüsü
  const kursu = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.25, 1.1), walnutMat);
  kursu.position.set(-3.3, 0.78, qiblaZ + frontDir * 1.1);
  group.add(kursu);

  // Suspended Chandelier (Avize)
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, mosque.h - 4.4, 6), goldMat);
  chain.position.set(0, mosque.h - (mosque.h - 4.4) * 0.5, 0);
  const ringBig = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 8, 28), goldMat);
  ringBig.rotation.x = Math.PI * 0.5;
  ringBig.position.set(0, 4.4, 0);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfde68a,
    emissiveIntensity: 1.5,
  });
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bulbMat);
    bulb.position.set(Math.cos(ang) * 2.3, 4.56, Math.sin(ang) * 2.3);
    group.add(bulb);
  }
  group.add(chain, ringBig);

  // 7. Minarets (Minareler with Şerefe Balconies, Conical Spire & Gold Alem)
  const serefeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffd570,
    emissiveIntensity: 0.9,
  });
  for (const mn of mosque.minarets) {
    const mGrp = new THREE.Group();
    mGrp.position.set(mn.dx, 0, mn.dz);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.5, 2.5), wallMat);
    plinth.position.y = 2.25;
    const trans = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.65, 2.0, 8), wallMat);
    trans.position.y = 5.4;
    const shaftH = Math.max(12, mn.height - 11.5);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.08, shaftH, 14), wallMat);
    shaft.position.y = 6.4 + shaftH * 0.5;
    shaft.castShadow = true;

    const s1Y = 6.4 + shaftH * (mn.doubleSerefe ? 0.62 : 0.85);
    const addSerefe = (sy: number) => {
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.05, 0.85, 16), trimMat);
      bal.position.y = sy;
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(1.54, 1.54, 0.55, 16, 1, true), trimMat);
      rail.position.y = sy + 0.65;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.08, 6, 20), serefeGlowMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = sy + 0.35;
      mGrp.add(bal, rail, ring);
    };
    addSerefe(s1Y);
    if (mn.doubleSerefe) {
      addSerefe(6.4 + shaftH * 0.92);
    }

    const petekH = 3.2;
    const petek = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, petekH, 12), wallMat);
    petek.position.y = 6.4 + shaftH + petekH * 0.5;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.86, 4.6, 14), domeMat);
    spire.position.y = 6.4 + shaftH + petekH + 2.2;
    const mAlem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.35, 8), goldMat);
    mAlem.position.y = 6.4 + shaftH + petekH + 5.1;
    const mCrescent = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 14, Math.PI * 1.4), goldMat);
    mCrescent.position.y = 6.4 + shaftH + petekH + 5.75;
    mCrescent.rotation.z = 0.5;

    mGrp.add(plinth, trans, shaft, petek, spire, mAlem, mCrescent);
    group.add(mGrp);
  }

  // 8. Covered Abdesthane Pavilion (Wudu Faucets, Marble Basin, Wooden Stools)
  const abd = new THREE.Group();
  abd.position.set(mosque.abdesthaneOffset.x, 0, mosque.abdesthaneOffset.z);
  const abdFloor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 4.0), tileMat);
  abdFloor.position.y = 0.08;
  abd.add(abdFloor);

  for (const [px, pz] of [
    [-2.2, -1.6],
    [2.2, -1.6],
    [-2.2, 1.6],
    [2.2, 1.6],
  ]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.9, 8), marbleMat);
    pCol.position.set(px, 1.55, pz);
    abd.add(pCol);
  }
  const abdRoof = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.28, 4.3), trimMat);
  abdRoof.position.y = 3.08;
  const abdCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.25, 4), domeMat);
  abdCap.rotation.y = Math.PI * 0.25;
  abdCap.position.y = 3.82;
  abd.add(abdRoof, abdCap);

  const basin = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.68, 0.72), marbleMat);
  basin.position.set(0, 0.42, 0);
  const waterStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.65, 0.08, 0.44),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.3 })
  );
  waterStrip.position.set(0, 0.73, 0);
  abd.add(basin, waterStrip);

  for (const fx of [-1.4, -0.7, 0, 0.7, 1.4]) {
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.28, 6), goldMat);
    tap.position.set(fx, 0.9, -0.2);
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.38, 8), walnutMat);
    stool.position.set(fx, 0.28, 0.85);
    abd.add(tap, stool);
  }
  const abdSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.65, 0.12),
    new THREE.MeshBasicMaterial({
      map: createFacilitySignTexture(anisotropy, 'ABDESTHANE', 'TEMİZLİK & ŞADIRVAN', '#0f766e', '#fef08a'),
    })
  );
  abdSign.position.set(0, 3.2, frontDir * 2.15);
  abd.add(abdSign);
  group.add(abd);

  // 9. Separate Tuvalet (WC) Annex
  const wc = new THREE.Group();
  wc.position.set(mosque.tuvaletOffset.x, 0, mosque.tuvaletOffset.z);
  const wcBase = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 3.4), tileMat);
  wcBase.position.y = 1.45;
  const wcRoof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.26, 3.8), trimMat);
  wcRoof.position.y = 2.95;
  wc.add(wcBase, wcRoof);

  // 3 WC cabin doors facing front courtyard
  const cabinDoorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  for (const dx of [-1.45, 0, 1.45]) {
    const cDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.14), cabinDoorMat);
    cDoor.position.set(dx, 1.15, frontDir * 1.72);
    wc.add(cDoor);
  }
  const wcSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.62, 0.12),
    new THREE.MeshBasicMaterial({
      map: createFacilitySignTexture(anisotropy, 'WC · TUVALET', 'BAY · BAYAN', '#1e3a8a', '#ffffff'),
    })
  );
  wcSign.position.set(0, 2.65, frontDir * 1.82);
  wc.add(wcSign);
  group.add(wc);

  return group;
}

export interface WavingFlagRef {
  mesh: THREE.Mesh;
  width: number;
}

function createWavingFlagMesh(width: number, height: number, flagTex: THREE.Texture): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, 10, 6);
  // Pin left edge (x = 0) directly at the flagpole so wind waves only ripple outward toward +width!
  geo.translate(width * 0.5, 0, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geo, mat);
}

function buildRoundaboutMesh(
  rb: RoundaboutDef,
  anisotropy: number,
  flagTex: THREE.Texture,
  asphaltBump: THREE.CanvasTexture,
  turkishFlagMeshes: WavingFlagRef[]
): THREE.Group {
  const group = new THREE.Group();
  const baseGroundY = getGroundHeight(rb.x, rb.z);
  group.position.set(rb.x, baseGroundY, rb.z);

  const plainAsphaltTex = createPlainAsphaltTexture(anisotropy);
  const asphaltRingMat = new THREE.MeshStandardMaterial({
    map: plainAsphaltTex,
    bumpMap: asphaltBump,
    bumpScale: 0.032,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.52,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  // Circular roundabout carriageway ring
  const ringGeo = new THREE.RingGeometry(rb.islandRadius - 0.15, rb.outerRadius + 0.85, 56);
  ringGeo.rotateX(-Math.PI / 2);
  const roadRing = new THREE.Mesh(ringGeo, asphaltRingMat);
  roadRing.position.y = 0.064;
  roadRing.receiveShadow = true;
  group.add(roadRing);

  // Crisp dashed circular lane markings inside roundabout
  const midR = (rb.islandRadius + rb.outerRadius) * 0.52;
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const dashCount = rb.outerRadius > 12 ? 24 : 16;
  for (let i = 0; i < dashCount; i++) {
    const a0 = (i / dashCount) * Math.PI * 2;
    const arc = new THREE.RingGeometry(midR - 0.09, midR + 0.09, 4, 1, a0, (Math.PI * 2) / dashCount * 0.5);
    arc.rotateX(-Math.PI / 2);
    const dMesh = new THREE.Mesh(arc, dashMat);
    dMesh.position.y = 0.078;
    group.add(dMesh);
  }

  // Travertine stone curb & landscaped green central island
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2d7c5, roughness: 0.72 });
  const turfMat = new THREE.MeshStandardMaterial({
    map: createGrassParkTexture(anisotropy),
    roughness: 0.9,
  });
  const islandCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(rb.islandRadius, rb.islandRadius + 0.22, 0.34, 40),
    curbMat
  );
  islandCurb.position.y = 0.17;
  islandCurb.receiveShadow = true;
  const islandTurf = new THREE.Mesh(
    new THREE.CylinderGeometry(rb.islandRadius - 0.35, rb.islandRadius - 0.35, 0.38, 40),
    turfMat
  );
  islandTurf.position.y = 0.19;
  group.add(islandCurb, islandTurf);

  // Radial flower beds around monument base
  const flowerColors = [0xdc2626, 0xfacc15, 0xf97316, 0xe11d48];
  const flowerCount = rb.islandRadius > 5 ? 12 : 8;
  for (let i = 0; i < flowerCount; i++) {
    const ang = (i / flowerCount) * Math.PI * 2;
    const rad = rb.islandRadius - 0.85;
    const patch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.75 })
    );
    patch.position.set(Math.cos(ang) * rad, 0.44, Math.sin(ang) * rad);
    group.add(patch);
  }

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.42 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x7c5c2e, metalness: 0.76, roughness: 0.28 });
  const darkBronzeMat = new THREE.MeshStandardMaterial({ color: 0x4b381b, metalness: 0.72, roughness: 0.34 });
  const plaqueTex = createMonumentPlaqueTexture(
    anisotropy,
    rb.monumentKind === 'ataturk_statue' ? 'TÜRKİYE CUMHURİYETİ' : 'HATAY ANITI · HONDA',
    rb.inscription
  );
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex });

  if (rb.monumentKind === 'ataturk_statue') {
    // Stepped Atatürk Statue Pedestal
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 3.2), marbleMat);
    step1.position.y = 0.56;
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 2.4), marbleMat);
    step2.position.y = 1.0;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.15, 1.85), marbleMat);
    plinth.position.y = 2.3;
    plinth.castShadow = true;

    const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.85), plaqueMat);
    plaqueFront.position.set(-0.93, 2.3, 0);
    plaqueFront.rotation.y = -Math.PI * 0.5;
    const plaqueEast = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.85), plaqueMat);
    plaqueEast.position.set(0.93, 2.3, 0);
    plaqueEast.rotation.y = Math.PI * 0.5;
    group.add(step1, step2, plinth, plaqueFront, plaqueEast);

    // Sculpted Bronze Atatürk Figure facing West (-X toward Köprübaşı Bridge!)
    const statue = new THREE.Group();
    statue.position.y = 3.4;
    statue.rotation.y = -Math.PI * 0.5;

    for (const lx of [-0.22, 0.22]) {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.15, 10), darkBronzeMat);
      boot.position.set(lx, 0.58, 0);
      statue.add(boot);
    }
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.55, 14), bronzeMat);
    coat.position.y = 1.72;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.65, 0.28), darkBronzeMat);
    cape.position.set(0, 1.65, -0.24);
    cape.rotation.x = 0.1;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.95, 0.52), bronzeMat);
    chest.position.y = 2.15;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10), bronzeMat);
    neck.position.y = 2.7;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), bronzeMat);
    head.position.y = 2.98;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), darkBronzeMat);
    hair.position.set(0, 3.04, -0.02);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.98, 10), bronzeMat);
    armR.position.set(0.42, 2.38, 0.36);
    armR.rotation.x = -Math.PI * 0.36;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 10), bronzeMat);
    armL.position.set(-0.48, 2.02, 0.04);
    armL.rotation.z = 0.15;
    statue.add(coat, cape, chest, neck, head, hair, armR, armL);
    statue.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    group.add(statue);

    // Tall Flagpole beside statue
    const fPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 7.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
    );
    fPole.position.set(1.6, 4.1, 1.4);
    const flag = createWavingFlagMesh(2.2, 1.45, flagTex);
    flag.position.set(1.6, 7.15, 1.4);
    turkishFlagMeshes.push({ mesh: flag, width: 2.2 });
    group.add(fPole, flag);
  } else {
    // Honda Kavşağı Atatürk & Hatay Independence Monument + Fountain Ring
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.6, 0.36, 32),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.3 })
    );
    pool.position.y = 0.42;
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 3.4), marbleMat);
    basePlinth.position.y = 1.2;
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.45, 5.6, 4), marbleMat);
    obelisk.rotation.y = Math.PI * 0.25;
    obelisk.position.y = 4.75;
    obelisk.castShadow = true;
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.22, 20), bronzeMat);
    medal.rotation.z = Math.PI * 0.5;
    medal.position.set(-1.12, 4.2, 0);
    const goldTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), bronzeMat);
    goldTop.position.y = 7.95;

    const plaqueW = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), plaqueMat);
    plaqueW.position.set(-1.72, 1.25, 0);
    plaqueW.rotation.y = -Math.PI * 0.5;
    const plaqueS = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), plaqueMat);
    plaqueS.position.set(0, 1.25, 1.72);

    const fPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.1, 8.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
    );
    fPole.position.set(2.4, 4.5, -2.2);
    const flag = createWavingFlagMesh(2.7, 1.75, flagTex);
    flag.position.set(2.4, 7.9, -2.2);
    turkishFlagMeshes.push({ mesh: flag, width: 2.7 });
    group.add(pool, basePlinth, obelisk, medal, goldTop, plaqueW, plaqueS, fPole, flag);
  }

  return group;
}

function buildGradePassMesh(
  gp: GradePassDef,
  anisotropy: number,
  asphaltBump: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  const isX = gp.axis === 'x';
  const deckTex = createPlainAsphaltTexture(anisotropy);
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    bumpMap: asphaltBump,
    bumpScale: 0.032,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.52,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65, metalness: 0.25 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const tunnelWallMat = new THREE.MeshStandardMaterial({
    map: createMosqueTileTexture(anisotropy, '#64748b'),
    roughness: 0.6,
  });
  const tunnelLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 1.4,
  });

  const width = gp.halfWidth * 2;
  const totalLen = gp.max - gp.min;
  const steps = Math.max(20, Math.round(totalLen / 3.0));
  const segStep = totalLen / steps;

  for (let i = 0; i < steps; i++) {
    const a0 = gp.min + i * segStep;
    const a1 = a0 + segStep;
    const aMid = (a0 + a1) * 0.5;
    const y0 = getGradePassRawElevation(gp, a0);
    const y1 = getGradePassRawElevation(gp, a1);
    const yMid = (y0 + y1) * 0.5;
    const dy = y1 - y0;
    const segLen = Math.hypot(segStep, dy) + 0.08;
    const pitch = Math.atan2(dy, segStep);

    const slabGroup = new THREE.Group();
    if (isX) {
      slabGroup.position.set(aMid, yMid, gp.coord);
      slabGroup.rotation.z = pitch;
    } else {
      slabGroup.position.set(gp.coord, yMid, aMid);
      slabGroup.rotation.x = -pitch;
    }

    const slabGeo = isX
      ? new THREE.BoxGeometry(segLen, 0.36, width)
      : new THREE.BoxGeometry(width, 0.36, segLen);
    const slab = new THREE.Mesh(slabGeo, deckMat);
    slab.position.y = -0.18;
    slab.receiveShadow = true;
    slab.castShadow = gp.kind === 'overpass';
    slabGroup.add(slab);

    const centerStripe = new THREE.Mesh(
      isX ? new THREE.BoxGeometry(segLen * 0.72, 0.03, 0.16) : new THREE.BoxGeometry(0.16, 0.03, segLen * 0.72),
      lineMat
    );
    centerStripe.position.y = 0.015;
    slabGroup.add(centerStripe);

    // Side safety curbs / jersey barriers along viaduct deck & ramps
    for (const side of [-1, 1]) {
      const offset = side * (gp.halfWidth + 0.16);
      const bH = gp.kind === 'overpass' ? 0.78 : 0.65;
      const bar = new THREE.Mesh(
        isX ? new THREE.BoxGeometry(segLen, bH, 0.32) : new THREE.BoxGeometry(0.32, bH, segLen),
        barrierMat
      );
      if (isX) bar.position.set(0, bH * 0.5 - 0.1, offset);
      else bar.position.set(offset, bH * 0.5 - 0.1, 0);
      slabGroup.add(bar);
    }

    group.add(slabGroup);
  }

  if (gp.kind === 'overpass') {
    // Concrete T-piers placed cleanly outside cross-street intersection!
    const pierCoords = [gp.flatMin - 3.5, gp.crossCoord - 8.2, gp.crossCoord + 8.2, gp.flatMax + 3.5];
    for (const pc of pierCoords) {
      const pY = getGradePassRawElevation(gp, pc);
      if (pY < 1.8) continue;
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.5, pY, 1.5), concreteMat);
      col.position.set(isX ? pc : gp.coord, pY * 0.5 - 0.15, isX ? gp.coord : pc);
      col.castShadow = true;
      const cap = new THREE.Mesh(
        isX ? new THREE.BoxGeometry(1.8, 0.65, width + 0.4) : new THREE.BoxGeometry(width + 0.4, 0.65, 1.8),
        concreteMat
      );
      cap.position.set(isX ? pc : gp.coord, pY - 0.52, isX ? gp.coord : pc);
      group.add(col, cap);
    }

    // Highway directional gantry signs at ramp entrances
    const signTex = createFacilitySignTexture(
      anisotropy,
      gp.name.toUpperCase(),
      'ÜST GEÇİT · TRANSİT TRAFİK',
      '#14532d',
      '#facc15'
    );
    const gantryMat = new THREE.MeshBasicMaterial({ map: signTex });
    for (const entrance of [gp.min + 3.5, gp.max - 3.5]) {
      const gGrp = new THREE.Group();
      gGrp.position.set(isX ? entrance : gp.coord, 0, isX ? gp.coord : entrance);
      if (!isX) gGrp.rotation.y = Math.PI * 0.5;
      for (const sSide of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), railMat);
        post.position.set(0, 2.6, sSide * (gp.halfWidth + 0.45));
        gGrp.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, width + 1.1), railMat);
      beam.position.set(0, 5.1, 0);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, width - 0.6), gantryMat);
      board.position.set(0, 4.95, 0);
      board.rotation.y = Math.PI * 0.5;
      gGrp.add(beam, board);
      group.add(gGrp);
    }
  } else {
    // Dal-Çık Underpass retaining walls, surface parapets, tunnel ceiling & LED strip lights
    const wallSpan = gp.max - gp.min;
    const midAlong = (gp.min + gp.max) * 0.5;
    const pitDepth = Math.abs(gp.elevation) + 0.6;
    for (const side of [-1, 1]) {
      const wOff = side * (gp.halfWidth + 0.25);
      const retWall = new THREE.Mesh(
        isX ? new THREE.BoxGeometry(wallSpan, pitDepth, 0.48) : new THREE.BoxGeometry(0.48, pitDepth, wallSpan),
        tunnelWallMat
      );
      retWall.position.set(isX ? midAlong : gp.coord + wOff, -pitDepth * 0.5 + 0.35, isX ? gp.coord + wOff : midAlong);
      group.add(retWall);

      // Street-level safety railing outside cross street
      for (const [segA, segB] of [
        [gp.min, gp.crossCoord - 6.2],
        [gp.crossCoord + 6.2, gp.max],
      ]) {
        const sl = segB - segA;
        const sm = (segA + segB) * 0.5;
        const topRail = new THREE.Mesh(
          isX ? new THREE.BoxGeometry(sl, 0.45, 0.22) : new THREE.BoxGeometry(0.22, 0.45, sl),
          railMat
        );
        topRail.position.set(isX ? sm : gp.coord + wOff, 0.58, isX ? gp.coord + wOff : sm);
        group.add(topRail);
      }
    }

    // Tunnel bore ceiling slab underneath cross street + bright interior LED strips
    const roofLen = 12.2;
    const tunnelRoof = new THREE.Mesh(
      isX ? new THREE.BoxGeometry(roofLen, 0.35, width + 0.8) : new THREE.BoxGeometry(width + 0.8, 0.35, roofLen),
      concreteMat
    );
    tunnelRoof.position.set(isX ? gp.crossCoord : gp.coord, -0.22, isX ? gp.coord : gp.crossCoord);
    group.add(tunnelRoof);

    for (const off of [-2.8, 0, 2.8]) {
      const led = new THREE.Mesh(
        isX ? new THREE.BoxGeometry(2.6, 0.08, 0.45) : new THREE.BoxGeometry(0.45, 0.08, 2.6),
        tunnelLedMat
      );
      led.position.set(isX ? gp.crossCoord + off : gp.coord, -0.44, isX ? gp.coord : gp.crossCoord + off);
      group.add(led);
    }

    const portalSignTex = createFacilitySignTexture(
      anisotropy,
      gp.name.toUpperCase(),
      'DAL-ÇIK ALT GEÇİT · YÜKSEKLİK 4.2m',
      '#1e3a8a',
      '#38bdf8'
    );
    const pMat = new THREE.MeshBasicMaterial({ map: portalSignTex });
    for (const portalAlong of [gp.min + 1.5, gp.max - 1.5]) {
      const pGrp = new THREE.Group();
      pGrp.position.set(isX ? portalAlong : gp.coord, 0, isX ? gp.coord : portalAlong);
      if (!isX) pGrp.rotation.y = Math.PI * 0.5;
      for (const sSide of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.6, 8), railMat);
        post.position.set(0, 2.3, sSide * (gp.halfWidth + 0.45));
        pGrp.add(post);
      }
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, width), pMat);
      board.position.set(0, 4.4, 0);
      board.rotation.y = Math.PI * 0.5;
      pGrp.add(board);
      group.add(pGrp);
    }
  }

  return group;
}

export interface TrafficSignalBulbRefs {
  red: THREE.Mesh;
  yellow: THREE.Mesh;
  green: THREE.Mesh;
}

export interface WorldBuildingRef {
  group: THREE.Group;
  x: number;
  z: number;
  isTall: boolean;
}

export interface StreetLampPos {
  x: number;
  z: number;
}

export interface WorldDynamicElements {
  skyMat: THREE.ShaderMaterial;
  skyDome: THREE.Mesh;
  turkishFlagMesh: THREE.Mesh;
  turkishFlagMeshes: WavingFlagRef[];
  riverWaterMesh: THREE.Mesh;
  seaWaterMesh: THREE.Mesh;
  waterfallMesh: THREE.Mesh;
  waterRippleTex: THREE.CanvasTexture;
  beaconGroup: THREE.Group;
  nsSignals: TrafficSignalBulbRefs[];
  ewSignals: TrafficSignalBulbRefs[];
  mobeseLeds: THREE.Mesh[];
  windowMats: THREE.MeshStandardMaterial[];
  neonMats: THREE.MeshStandardMaterial[];
  streetLampBulbMat: THREE.MeshStandardMaterial;
  streetLampPositions: StreetLampPos[];
  buildingRefs: WorldBuildingRef[];
  cullableProps: WorldBuildingRef[];
  homeTvScreen?: THREE.Mesh;
}

export function buildHatayWorld(
  scene: THREE.Scene,
  anisotropy: number,
  isMobileDevice = false
): WorldDynamicElements {
  const shadowTex = createContactShadowTexture();
  const brandTextures: BrandTextures = {
    sariyer: createSariyerColaTexture(anisotropy),
    uludag: createUludagGazozTexture(anisotropy),
    bakkalShelf: createBakkalShelfTexture(anisotropy),
    butcherShowcase: createButcherShowcaseTexture(anisotropy),
    marketAisle: createMarketAisleTexture(anisotropy, '#1d4ed8'),
    posCheckout: createPosCheckoutTexture(anisotropy),
    homeTv: createHomeTvTexture(anisotropy),
    crates: [
      createManavCrateTexture('nar', anisotropy),
      createManavCrateTexture('biber', anisotropy),
      createManavCrateTexture('domates', anisotropy),
      createManavCrateTexture('mandalina', anisotropy),
    ],
  };

  // 0. 24-Hour Mediterranean Sky Dome (Sun + Golden Sunset + Full Moon + Starfield!)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      sunDir: { value: new THREE.Vector3(0.45, 0.55, 0.35).normalize() },
      moonDir: { value: new THREE.Vector3(-0.4, 0.45, -0.35).normalize() },
      nightMix: { value: 0.0 },
      sunsetMix: { value: 0.0 },
      timeSec: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 sunDir;
      uniform vec3 moonDir;
      uniform float nightMix;
      uniform float sunsetMix;
      uniform float timeSec;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 dayHorizon = vec3(0.82, 0.77, 0.68);
        vec3 dayLowSky  = vec3(0.62, 0.84, 0.98);
        vec3 dayMid     = vec3(0.24, 0.66, 0.99);
        vec3 dayZenith  = vec3(0.06, 0.39, 0.89);
        vec3 daySky = mix(dayHorizon, dayLowSky, smoothstep(0.0, 0.13, h));
        daySky = mix(daySky, dayMid, smoothstep(0.10, 0.32, h));
        daySky = mix(daySky, dayZenith, smoothstep(0.28, 0.88, h));

        vec3 duskHorizon = vec3(0.99, 0.60, 0.28);
        vec3 duskMid     = vec3(0.68, 0.36, 0.56);
        vec3 duskZenith  = vec3(0.18, 0.19, 0.42);
        vec3 duskSky = mix(duskHorizon, duskMid, smoothstep(0.0, 0.3, h));
        duskSky = mix(duskSky, duskZenith, smoothstep(0.25, 0.85, h));

        vec3 nightHorizon = vec3(0.13, 0.21, 0.36);
        vec3 nightMid     = vec3(0.06, 0.11, 0.24);
        vec3 nightZenith  = vec3(0.02, 0.05, 0.12);
        vec3 nightSky = mix(nightHorizon, nightMid, smoothstep(0.0, 0.3, h));
        nightSky = mix(nightSky, nightZenith, smoothstep(0.25, 0.85, h));

        vec3 sky = mix(daySky, duskSky, sunsetMix * (1.0 - nightMix * 0.7));
        sky = mix(sky, nightSky, nightMix);

        float sunAmt = max(dot(d, sunDir), 0.0);
        sky += vec3(1.0, 0.93, 0.78) * (1.0 - nightMix) * (pow(sunAmt, 20.0) * 0.34 + pow(sunAmt, 160.0) * 0.78);

        float moonAmt = max(dot(d, moonDir), 0.0);
        float moonDisc = smoothstep(0.9978, 0.9986, moonAmt);
        float moonHalo = pow(moonAmt, 14.0) * 0.28 + pow(moonAmt, 64.0) * 0.45;
        sky += vec3(0.84, 0.91, 1.0) * (0.25 + 0.75 * nightMix) * moonHalo;
        sky = mix(sky, vec3(0.98, 0.99, 1.0), moonDisc * smoothstep(0.12, 0.6, nightMix));

        if (nightMix > 0.15 && h > 0.06) {
          vec3 grid = floor(d * 180.0);
          float sVal = hash(grid);
          if (sVal > 0.992) {
            float twinkle = 0.55 + 0.45 * sin(timeSec * 3.0 + sVal * 90.0);
            sky += vec3(0.9, 0.95, 1.0) * nightMix * smoothstep(0.06, 0.25, h) * twinkle * 0.85;
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(275, 20, 14), skyMat);
  scene.add(skyDome);

  // 1. 3.0 km Urban Ground + Batı Antakya Sand + Amanos/Habibi Neccar Mountain Ridge (with exact inner cutout for sunken Dal-Çık Underpasses)
  const terrainGeo = new THREE.PlaneGeometry(3000, 3000, 120, 120);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    let vy = -0.08;

    if (vx < SEA_X_START + 7) {
      vy = -Math.min(1.6, ((SEA_X_START + 7 - vx) / 26) * 1.6) - 0.08;
    } else if (vx > MOUNTAIN_X_START + 6) {
      const dx = vx - (MOUNTAIN_X_START + 6);
      const wave = Math.sin(vz * 0.05) * 2.2 + Math.cos(vz * 0.025) * 3.2;
      vy = Math.max(0, dx * 0.36 + wave * Math.min(1, dx / 25));
    }
    posAttr.setY(i, vy);

    if (vx < SEA_X_START + 45) {
      tmpColor.setHex(0xe5c998); // Batı Antakya sunlit beach sand
    } else if (vx > MOUNTAIN_X_START) {
      tmpColor.setHex(vy > 12 ? 0x9b8a70 : 0x5c7f43); // Habibi Neccar forested hills & warm stone ridge
    } else if (vx > 24 && vx < 200 && vz > 68 && vz < 260) {
      tmpColor.setHex(0x56873d); // Lush Harbiye & Defne greenery
    } else {
      tmpColor.setHex(0xb0a28b); // Warm Mediterranean sunlit limestone under-layer
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  // Cut exact grid rectangle [-125..200] x [-125..125] (aligns 1:1 with 25m grid steps!)
  if (terrainGeo.index) {
    const srcIdx = terrainGeo.index.array;
    const filteredIdx: number[] = [];
    for (let i = 0; i < srcIdx.length; i += 3) {
      const a = srcIdx[i];
      const b = srcIdx[i + 1];
      const c = srcIdx[i + 2];
      const cx = (posAttr.getX(a) + posAttr.getX(b) + posAttr.getX(c)) / 3;
      const cz = (posAttr.getZ(a) + posAttr.getZ(b) + posAttr.getZ(c)) / 3;
      if (cx > -125 && cx < 200 && cz > -125 && cz < 125) continue;
      filteredIdx.push(a, b, c);
    }
    terrainGeo.setIndex(filteredIdx);
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.32,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Inner [-125..200] x [-125..125] ground sheet with clean rectangular holes for sunken Dal-Çık underpasses
  const innerGroundShape = new THREE.Shape();
  innerGroundShape.moveTo(-125, -125);
  innerGroundShape.lineTo(200, -125);
  innerGroundShape.lineTo(200, 125);
  innerGroundShape.lineTo(-125, 125);
  innerGroundShape.closePath();

  const pushGroundHole = (x0: number, x1: number, z0: number, z1: number) => {
    const hole = new THREE.Path();
    // Shape XY rotated -PI/2 around X -> world (x, -y), so y0 = -z1, y1 = -z0
    hole.moveTo(x0, -z1);
    hole.lineTo(x1, -z1);
    hole.lineTo(x1, -z0);
    hole.lineTo(x0, -z0);
    hole.closePath();
    innerGroundShape.holes.push(hole);
  };

  for (const up of UNDERPASSES) {
    const spans: [number, number][] = [
      [up.min + 0.15, up.crossCoord - 5.95],
      [up.crossCoord + 5.95, up.max - 0.15],
    ];
    for (const [s0, s1] of spans) {
      if (up.axis === 'x') {
        pushGroundHole(s0, s1, up.coord - up.halfWidth, up.coord + up.halfWidth);
      } else {
        pushGroundHole(up.coord - up.halfWidth, up.coord + up.halfWidth, s0, s1);
      }
    }
  }

  const innerGroundGeo = new THREE.ShapeGeometry(innerGroundShape);
  innerGroundGeo.rotateX(-Math.PI / 2);
  const innerGroundMesh = new THREE.Mesh(
    innerGroundGeo,
    new THREE.MeshStandardMaterial({ color: 0xb0a28b, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.32 })
  );
  innerGroundMesh.position.y = -0.08;
  innerGroundMesh.receiveShadow = true;
  scene.add(innerGroundMesh);

  // 2. Instanced Sidewalks, Green Parks & Stone Walking Paths across ALL 2 km City Blocks!
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const unitPlaneGeo = new THREE.PlaneGeometry(1, 1);
  unitPlaneGeo.rotateX(-Math.PI / 2);

  const sidewalkTex = createSidewalkTileTexture(anisotropy);
  const sidewalkBump = createSidewalkBumpTexture(anisotropy);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sidewalkTex,
    bumpMap: sidewalkBump,
    bumpScale: 0.028,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  if (SIDEWALK_BLOCKS.length > 0) {
    const sidewalkInst = new THREE.InstancedMesh(unitPlaneGeo, sidewalkMat, SIDEWALK_BLOCKS.length);
    sidewalkInst.receiveShadow = true;
    SIDEWALK_BLOCKS.forEach((sw, idx) => {
      dummy.position.set(sw.x, 0.04, sw.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sw.w, 1, sw.d);
      dummy.updateMatrix();
      sidewalkInst.setMatrixAt(idx, dummy.matrix);
      tint.setHex(sw.hasPark ? 0xf2ece0 : 0xe9e2d4);
      sidewalkInst.setColorAt(idx, tint);
    });
    sidewalkInst.instanceMatrix.needsUpdate = true;
    if (sidewalkInst.instanceColor) sidewalkInst.instanceColor.needsUpdate = true;
    sidewalkInst.computeBoundingSphere();
    scene.add(sidewalkInst);
  }

  const grassTex = createGrassParkTexture(anisotropy);
  const parkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: grassTex,
    roughness: 0.9,
    metalness: 0.01,
    envMapIntensity: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  if (PARK_ZONES.length > 0) {
    const parkInst = new THREE.InstancedMesh(unitPlaneGeo, parkMat, PARK_ZONES.length);
    parkInst.receiveShadow = true;
    PARK_ZONES.forEach((pk, idx) => {
      dummy.position.set(pk.x, 0.065, pk.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(pk.w, 1, pk.d);
      dummy.updateMatrix();
      parkInst.setMatrixAt(idx, dummy.matrix);
      tint.setHSL(0.28 + ((idx % 5) - 2) * 0.012, 0.42, pk.hasPark ? 0.47 : 0.41);
      parkInst.setColorAt(idx, tint);
    });
    parkInst.instanceMatrix.needsUpdate = true;
    if (parkInst.instanceColor) parkInst.instanceColor.needsUpdate = true;
    parkInst.computeBoundingSphere();
    scene.add(parkInst);
  }

  const cobbleTex = createCobbleTexture(anisotropy);
  const walkPathMat = new THREE.MeshStandardMaterial({
    color: 0xf1ebe0,
    map: cobbleTex,
    bumpMap: sidewalkBump,
    bumpScale: 0.022,
    roughness: 0.84,
    envMapIntensity: 0.38,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  if (PARK_WALK_PATHS.length > 0) {
    const walkInst = new THREE.InstancedMesh(unitPlaneGeo, walkPathMat, PARK_WALK_PATHS.length);
    walkInst.receiveShadow = true;
    PARK_WALK_PATHS.forEach((wp, idx) => {
      dummy.position.set(wp.x, 0.09, wp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(wp.w, 1, wp.d);
      dummy.updateMatrix();
      walkInst.setMatrixAt(idx, dummy.matrix);
    });
    walkInst.instanceMatrix.needsUpdate = true;
    walkInst.computeBoundingSphere();
    scene.add(walkInst);
  }

  // Downtown Featured Shop Plazas (instanced)
  const plazaSpecs: [number, number, number, number][] = [
    [54, -15, 56, 17],
    [46, 16, 40, 17],
    [8.2, 12.2, 8.2, 8.2],
    [106, 44, 24, 18],
    [-64, 44, 26, 16],
    [168, -16, 28, 18],
  ];
  const plazaInst = new THREE.InstancedMesh(unitPlaneGeo, walkPathMat, plazaSpecs.length);
  plazaInst.receiveShadow = true;
  plazaSpecs.forEach(([px, pz, pw, pd], idx) => {
    dummy.position.set(px, 0.09, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(pw, 1, pd);
    dummy.updateMatrix();
    plazaInst.setMatrixAt(idx, dummy.matrix);
  });
  plazaInst.instanceMatrix.needsUpdate = true;
  plazaInst.computeBoundingSphere();
  scene.add(plazaInst);

  // 3. Clean, Smooth, Unobstructed Asphalt Road Network (split cleanly around Underpass ramp pits!)
  const splitSpanExcluding = (
    spans: [number, number][],
    cuts: [number, number][]
  ): [number, number][] => {
    let cur = spans;
    for (const [c0, c1] of cuts) {
      const next: [number, number][] = [];
      for (const [s0, s1] of cur) {
        if (c1 <= s0 || c0 >= s1) {
          next.push([s0, s1]);
        } else {
          if (c0 > s0 + 0.5) next.push([s0, c0]);
          if (c1 < s1 - 0.5) next.push([c1, s1]);
        }
      }
      cur = next;
    }
    return cur;
  };

  const asphaltTex = createAsphaltTexture(anisotropy);
  const plainAsphaltTex = createPlainAsphaltTexture(anisotropy);
  const asphaltBump = createAsphaltBumpTexture(anisotropy);
  const interAsphaltBump = asphaltBump.clone();
  interAsphaltBump.needsUpdate = true;
  interAsphaltBump.repeat.set(2, 2);
  const xRoads = ROADS.filter((r) => r.axis === 'x');
  const zRoads = ROADS.filter((r) => r.axis === 'z');

  const zRoadTex = asphaltTex.clone();
  zRoadTex.needsUpdate = true;
  zRoadTex.repeat.set(1, 95);
  const zRoadBump = asphaltBump.clone();
  zRoadBump.needsUpdate = true;
  zRoadBump.repeat.set(1, 95);
  const zRoadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: zRoadTex,
    bumpMap: zRoadBump,
    bumpScale: 0.032,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.52,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  for (const r of zRoads) {
    const cuts: [number, number][] = [];
    for (const up of UNDERPASSES) {
      if (up.axis === 'z' && Math.abs(up.coord - r.coord) < 0.5) {
        cuts.push([up.min + 0.15, up.crossCoord - 5.95], [up.crossCoord + 5.95, up.max - 0.15]);
      }
    }
    const spans = splitSpanExcluding([[r.min, r.max]], cuts);
    const width = r.halfWidth * 2;
    for (const [sMin, sMax] of spans) {
      const length = sMax - sMin;
      if (length <= 1) continue;
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), zRoadMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.set(r.coord, 0.01, (sMin + sMax) * 0.5);
      roadMesh.receiveShadow = true;
      scene.add(roadMesh);
    }
  }

  const xWestTex = asphaltTex.clone();
  xWestTex.needsUpdate = true;
  xWestTex.repeat.set(1, 48);
  const xRoadBump = asphaltBump.clone();
  xRoadBump.needsUpdate = true;
  xRoadBump.repeat.set(1, 48);
  const xWestMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: xWestTex,
    bumpMap: xRoadBump,
    bumpScale: 0.032,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.52,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  for (const r of xRoads) {
    const cuts: [number, number][] = [];
    for (const up of UNDERPASSES) {
      if (up.axis === 'x' && Math.abs(up.coord - r.coord) < 0.5) {
        cuts.push([up.min + 0.15, up.crossCoord - 5.95], [up.crossCoord + 5.95, up.max - 0.15]);
      }
    }
    const spans = splitSpanExcluding(
      [
        [r.min, -14],
        [2, r.max],
      ],
      cuts
    );
    for (const [sMin, sMax] of spans) {
      const length = sMax - sMin;
      if (length <= 1) continue;
      const width = r.halfWidth * 2;
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), xWestMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.rotation.z = Math.PI / 2;
      roadMesh.position.set((sMin + sMax) * 0.5, 0.028, r.coord);
      roadMesh.receiveShadow = true;
      scene.add(roadMesh);
    }
  }

  const interMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plainAsphaltTex,
    bumpMap: interAsphaltBump,
    bumpScale: 0.032,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.52,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const interGeo = new THREE.PlaneGeometry(11.8, 12.0);
  const interInst = new THREE.InstancedMesh(interGeo, interMat, xRoads.length * zRoads.length);
  interInst.receiveShadow = true;
  let interIdx = 0;
  for (const xr of xRoads) {
    for (const zr of zRoads) {
      dummy.position.set(zr.coord, 0.046, xr.coord);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      interInst.setMatrixAt(interIdx++, dummy.matrix);
    }
  }
  interInst.instanceMatrix.needsUpdate = true;
  interInst.computeBoundingSphere();
  scene.add(interInst);

  // 4. Asi Nehri (Orontes River 2.6 km) + Sliced Stone Embankments + Akdeniz Sea
  const riverbed = new THREE.Mesh(
    new THREE.PlaneGeometry(16.2, 2600),
    new THREE.MeshStandardMaterial({ color: 0x3f372d, roughness: 0.96 })
  );
  riverbed.rotation.x = -Math.PI / 2;
  riverbed.position.set(RIVER_CENTER_X, -1.45, 0);
  scene.add(riverbed);

  const waterRippleTex = createWaterRippleTexture(anisotropy);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x147d8c,
    bumpMap: waterRippleTex,
    bumpScale: 0.095,
    roughness: 0.12,
    metalness: 0.38,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0.88,
  });
  const riverWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 2600, 8, 72), waterMat);
  riverWaterMesh.rotation.x = -Math.PI / 2;
  riverWaterMesh.position.set(RIVER_CENTER_X, -0.55, 0);
  scene.add(riverWaterMesh);

  const seaWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(800, 2900, 20, 24), waterMat);
  seaWaterMesh.rotation.x = -Math.PI / 2;
  seaWaterMesh.position.set(SEA_X_START - 400, -0.5, 0);
  scene.add(seaWaterMesh);

  const quayMat = new THREE.MeshStandardMaterial({ color: 0xb9a892, roughness: 0.86, envMapIntensity: 0.38 });
  const sortedBridges = [...BRIDGES].sort((a, b) => a.zCenter - b.zCenter);
  const quaySpans: [number, number][] = [];
  let cursorZ = -1160;
  for (const b of sortedBridges) {
    const gapEnd = b.zCenter - b.halfWidth - 0.5;
    if (gapEnd > cursorZ + 1) {
      quaySpans.push([cursorZ, gapEnd]);
    }
    cursorZ = b.zCenter + b.halfWidth + 0.5;
  }
  if (cursorZ < 1160) quaySpans.push([cursorZ, 1160]);

  for (const bankX of [-14.3, 2.3]) {
    for (const [z0, z1] of quaySpans) {
      const len = z1 - z0;
      const quay = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, len), quayMat);
      quay.position.set(bankX, -0.62, (z0 + z1) * 0.5);
      scene.add(quay);
    }
  }

  // 5. Flush Bridges spanning Asi Nehri + Shared Bridge Streetlight Material
  const bridgeStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c4ac, roughness: 0.78, envMapIntensity: 0.42 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3b3834, roughness: 0.46, metalness: 0.62, envMapIntensity: 0.85 });
  const bridgeAsphaltTex = plainAsphaltTex.clone();
  bridgeAsphaltTex.needsUpdate = true;
  const bridgeDeckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bridgeAsphaltTex,
    bumpMap: interAsphaltBump,
    bumpScale: 0.032,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.52,
  });
  const streetLampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5cc,
    emissive: 0xffd570,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });

  for (const b of BRIDGES) {
    const bGroup = new THREE.Group();
    const spanLen = 16.4;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.34, b.halfWidth * 2), bridgeDeckMat);
    deck.position.set(RIVER_CENTER_X, b.deckHeight - 0.17, b.zCenter);
    bGroup.add(deck);

    for (const [rampX, rotZ] of [
      [-15.2, 0.055],
      [3.2, -0.055],
    ] as [number, number][]) {
      const ramp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, b.halfWidth * 2), bridgeDeckMat);
      ramp.rotation.order = 'YXZ';
      ramp.rotation.x = -Math.PI / 2;
      ramp.rotation.z = rotZ;
      ramp.position.set(rampX, b.deckHeight * 0.5 + 0.02, b.zCenter);
      bGroup.add(ramp);
    }

    for (const side of [-1, 1]) {
      const railZ = b.zCenter + side * (b.halfWidth + 0.32);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.72, 0.42), bridgeStoneMat);
      rail.position.set(RIVER_CENTER_X, b.deckHeight + 0.36, railZ);
      bGroup.add(rail);

      for (const lx of [-11, -1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 8), railMat);
        post.position.set(lx, b.deckHeight + 1.85, railZ);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), streetLampBulbMat);
        globe.position.set(lx, b.deckHeight + 3.4, railZ);
        bGroup.add(post, globe);
      }
    }
    scene.add(bGroup);
  }

  // 6. Harbiye Waterfall Cascade
  const waterfallMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 12.0, 6, 12),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  waterfallMesh.position.set(64, 5.8, 89.2);
  waterfallMesh.rotation.y = -Math.PI * 0.18;
  scene.add(waterfallMesh);

  const poolMesh = new THREE.Mesh(new THREE.CircleGeometry(7.5, 24), waterMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.set(60, 0.115, 84);
  scene.add(poolMesh);

  // 7. Dense 2 km Buildings, Modern Towers, Landmarks & Enterable Walk-In Shops
  const stoneWallBump = createStoneWallBumpTexture(anisotropy);
  const sharedWindowMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xffd27d,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.62,
    envMapIntensity: 1.25,
  });
  const sharedBuildingMats: SharedWorldBuildingMats = {
    windowMat: sharedWindowMat,
    woodMat: new THREE.MeshStandardMaterial({ color: 0x6b3f23, roughness: 0.76, envMapIntensity: 0.4 }),
    modernFrameMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.64, envMapIntensity: 0.95 }),
    modernRoofMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.52, envMapIntensity: 0.85 }),
    stoneWallBump,
    sidewalkBump,
    modernGlassMats: new Map(),
    wallMats: new Map(),
    roofMats: new Map(),
  };

  const stoneTexCache = new Map<number, THREE.CanvasTexture>();
  const buildingRefs: WorldBuildingRef[] = [];
  const cullableProps: WorldBuildingRef[] = [];
  const neonMats: THREE.MeshStandardMaterial[] = [];

  const coreBuildings = BUILDINGS.filter((b) => !b.visualOnly && !b.id.startsWith('city_blk_'));
  const outerBuildings = BUILDINGS.filter((b) => !b.visualOnly && b.id.startsWith('city_blk_'));

  for (const b of coreBuildings) {
    const grp = createBuildingMesh(b, anisotropy, stoneTexCache, sharedBuildingMats);
    scene.add(grp);
    buildingRefs.push({
      group: grp,
      x: b.x,
      z: b.z,
      isTall: b.kind === 'modern_tower' || b.kind === 'modern_plaza' || b.h >= 18,
    });
  }

  // Batch ALL outer 2 km city blocks (modern towers, plazas, balconned apartments + rooftop water tanks/solar/dishes) via InstancedMesh!
  const outerModern = outerBuildings.filter((b) => b.kind === 'modern_tower' || b.kind === 'modern_plaza');
  const outerTowersOnly = outerModern.filter((b) => b.kind === 'modern_tower');
  const outerApts = outerBuildings.filter((b) => b.kind === 'house');
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const arch = getSharedArchMats();

  if (outerModern.length > 0) {
    const towerGlassTex = createModernGlassTexture(anisotropy, '#cbd5e1');
    const instGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: towerGlassTex,
      emissive: 0xffe4a0,
      emissiveMap: towerGlassTex,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.68,
      envMapIntensity: 1.35,
    });
    sharedBuildingMats.modernGlassMats.set(0xffffff, instGlassMat);

    const towerCoreInst = new THREE.InstancedMesh(unitBoxGeo, instGlassMat, outerModern.length);
    const towerPodiumInst = new THREE.InstancedMesh(unitBoxGeo, sharedBuildingMats.modernFrameMat, outerModern.length);
    const towerCrownInst = new THREE.InstancedMesh(
      unitBoxGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 }),
      outerModern.length
    );

    outerModern.forEach((b, idx) => {
      const by = getGroundHeight(b.x, b.z);
      const isT = b.kind === 'modern_tower';
      const podH = isT ? 4.4 : 3.8;
      const upperH = Math.max(6, b.h - podH);

      dummy.position.set(b.x, by + podH * 0.5, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.w + 0.6, podH, b.d + 0.6);
      dummy.updateMatrix();
      towerPodiumInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(b.x, by + podH + upperH * 0.5, b.z);
      dummy.scale.set(b.w, upperH, b.d);
      dummy.updateMatrix();
      towerCoreInst.setMatrixAt(idx, dummy.matrix);
      tint.setHex(b.color).lerp(new THREE.Color(0xffffff), 0.32);
      towerCoreInst.setColorAt(idx, tint);

      const crownH = isT ? 2.6 : 1.5;
      dummy.position.set(b.x, by + b.h + crownH * 0.5, b.z);
      dummy.scale.set(b.w * 0.78, crownH, b.d * 0.78);
      dummy.updateMatrix();
      towerCrownInst.setMatrixAt(idx, dummy.matrix);
      tint.setHex(b.roofColor);
      towerCrownInst.setColorAt(idx, tint);
    });

    for (const im of [towerCoreInst, towerPodiumInst, towerCrownInst]) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = !isMobileDevice;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      scene.add(im);
    }

    if (outerTowersOnly.length > 0) {
      const spireGeo = new THREE.CylinderGeometry(0.08, 0.18, 4.5, 6);
      const spireInst = new THREE.InstancedMesh(spireGeo, arch.steelFrameMat, outerTowersOnly.length);
      outerTowersOnly.forEach((b, idx) => {
        const by = getGroundHeight(b.x, b.z);
        dummy.position.set(b.x, by + b.h + 4.8, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spireInst.setMatrixAt(idx, dummy.matrix);
      });
      spireInst.instanceMatrix.needsUpdate = true;
      spireInst.computeBoundingSphere();
      scene.add(spireInst);
    }
  }

  if (outerApts.length > 0) {
    const neutralStoneTex = createStoneWallTexture(anisotropy, '#e8e2d8');
    const instAptMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: neutralStoneTex,
      bumpMap: stoneWallBump,
      bumpScale: 0.055,
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.42,
    });

    const aptBodyInst = new THREE.InstancedMesh(unitBoxGeo, instAptMat, outerApts.length);
    const aptTerraceInst = new THREE.InstancedMesh(unitBoxGeo, arch.terraceTileMat, outerApts.length);
    const aptTankInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.35, 10),
      arch.tankWhiteMat,
      outerApts.length
    );
    const aptSolarInst = new THREE.InstancedMesh(unitBoxGeo, arch.solarPanelMat, outerApts.length);
    const aptDishInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.52, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.38),
      arch.dishWhiteMat,
      outerApts.length
    );

    // Pre-count trims, balconies, railings & windows across outerApts
    let trimCount = 0;
    let balCount = 0;
    let railCount = 0;
    let winCount = 0;
    for (const b of outerApts) {
      const stories = Math.max(1, Math.round(b.h / 3.4));
      trimCount += 1 + (stories - 1) + 5; // plinth + story bands + roof slab + 4 parapets
      balCount += Math.max(0, stories - 1) * 4;
      railCount += Math.max(0, stories - 1) * 8;
      winCount += stories * 8;
    }

    const aptTrimInst = new THREE.InstancedMesh(unitBoxGeo, arch.concreteMat, trimCount);
    const aptBalInst = new THREE.InstancedMesh(unitBoxGeo, arch.concreteMat, Math.max(1, balCount));
    const aptRailInst = new THREE.InstancedMesh(unitBoxGeo, arch.railingMat, Math.max(1, railCount));
    const aptWinInst = new THREE.InstancedMesh(unitBoxGeo, sharedWindowMat, Math.max(1, winCount));

    let tIdx = 0;
    let bIdx = 0;
    let rIdx = 0;
    let wIdx = 0;

    outerApts.forEach((b, idx) => {
      const by = getGroundHeight(b.x, b.z);
      const stories = Math.max(1, Math.round(b.h / 3.4));

      // Main colorful apartment facade
      dummy.position.set(b.x, by + b.h * 0.5, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      aptBodyInst.setMatrixAt(idx, dummy.matrix);
      tint.setHex(b.color);
      aptBodyInst.setColorAt(idx, tint);

      // Terracotta roof terrace + rooftop water tank + solar heater + satellite dish
      dummy.position.set(b.x, by + b.h + 0.34, b.z);
      dummy.scale.set(b.w - 0.5, 0.08, b.d - 0.5);
      dummy.updateMatrix();
      aptTerraceInst.setMatrixAt(idx, dummy.matrix);

      const roofY = by + b.h + 0.36;
      dummy.position.set(b.x + b.w * 0.28, roofY + 1.1, b.z - b.d * 0.25);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      aptTankInst.setMatrixAt(idx, dummy.matrix);
      tint.setHex(Math.abs(Math.round(b.x)) % 2 === 0 ? 0x0284c7 : 0xf8fafc);
      aptTankInst.setColorAt(idx, tint);

      dummy.position.set(b.x - b.w * 0.24, roofY + 0.65, b.z + b.d * 0.24);
      dummy.rotation.set(-0.58, 0, 0);
      dummy.scale.set(1.9, 1.35, 0.08);
      dummy.updateMatrix();
      aptSolarInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(b.x + b.w * 0.4, roofY + 0.95, b.z + b.d * 0.4);
      dummy.rotation.set(0.92, -0.5, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      aptDishInst.setMatrixAt(idx, dummy.matrix);

      // Plinth + story bands + roof slab + parapets
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(b.x, by + 0.42, b.z);
      dummy.scale.set(b.w + 0.18, 0.85, b.d + 0.18);
      dummy.updateMatrix();
      aptTrimInst.setMatrixAt(tIdx++, dummy.matrix);

      for (let s = 1; s < stories; s++) {
        dummy.position.set(b.x, by + s * (b.h / stories), b.z);
        dummy.scale.set(b.w + 0.22, 0.18, b.d + 0.22);
        dummy.updateMatrix();
        aptTrimInst.setMatrixAt(tIdx++, dummy.matrix);
      }

      dummy.position.set(b.x, by + b.h + 0.16, b.z);
      dummy.scale.set(b.w + 0.5, 0.32, b.d + 0.5);
      dummy.updateMatrix();
      aptTrimInst.setMatrixAt(tIdx++, dummy.matrix);

      const paraY = by + b.h + 0.73;
      for (const sz of [-1, 1]) {
        dummy.position.set(b.x, paraY, b.z + sz * (b.d * 0.5 + 0.06));
        dummy.scale.set(b.w + 0.36, 0.82, 0.26);
        dummy.updateMatrix();
        aptTrimInst.setMatrixAt(tIdx++, dummy.matrix);
      }
      for (const sx of [-1, 1]) {
        dummy.position.set(b.x + sx * (b.w * 0.5 + 0.06), paraY, b.z);
        dummy.scale.set(0.26, 0.82, b.d + 0.36);
        dummy.updateMatrix();
        aptTrimInst.setMatrixAt(tIdx++, dummy.matrix);
      }

      // Balconies & Railings on upper floors
      for (let floor = 1; floor < stories; floor++) {
        const fy = by + floor * (b.h / stories) - 0.1;
        for (const zDir of [-1, 1]) {
          const balW = Math.min(b.w * 0.46, 5.2);
          const balD = 1.15;
          const balZ = b.z + zDir * (b.d * 0.5 + balD * 0.48);
          const balX = b.x + (floor % 2 === 0 ? 1 : -1) * (b.w * 0.2);

          dummy.position.set(balX, fy, balZ);
          dummy.scale.set(balW, 0.18, balD);
          dummy.updateMatrix();
          aptBalInst.setMatrixAt(bIdx++, dummy.matrix);

          dummy.position.set(balX, fy + 0.48, balZ + zDir * (balD * 0.46));
          dummy.scale.set(balW, 0.85, 0.08);
          dummy.updateMatrix();
          aptRailInst.setMatrixAt(rIdx++, dummy.matrix);

          dummy.position.set(balX - balW * 0.48, fy + 0.48, balZ);
          dummy.scale.set(0.08, 0.85, balD);
          dummy.updateMatrix();
          aptRailInst.setMatrixAt(rIdx++, dummy.matrix);

          dummy.position.set(balX + balW * 0.48, fy + 0.48, balZ);
          dummy.scale.set(0.08, 0.85, balD);
          dummy.updateMatrix();
          aptRailInst.setMatrixAt(rIdx++, dummy.matrix);
        }
        for (const xDir of [-1, 1]) {
          const sideBalW = 1.05;
          const sideBalD = Math.min(b.d * 0.42, 4.4);
          const sideBalX = b.x + xDir * (b.w * 0.5 + sideBalW * 0.46);
          const sideBalZ = b.z + (floor % 2 === 0 ? -1 : 1) * (b.d * 0.2);

          dummy.position.set(sideBalX, fy, sideBalZ);
          dummy.scale.set(sideBalW, 0.18, sideBalD);
          dummy.updateMatrix();
          aptBalInst.setMatrixAt(bIdx++, dummy.matrix);

          dummy.position.set(sideBalX + xDir * (sideBalW * 0.46), fy + 0.48, sideBalZ);
          dummy.scale.set(0.08, 0.85, sideBalD);
          dummy.updateMatrix();
          aptRailInst.setMatrixAt(rIdx++, dummy.matrix);
        }
      }

      // Glowing windows on all 4 sides (offset clearly off outer wall face)
      for (let floor = 0; floor < stories; floor++) {
        const wy = by + (floor === 0 ? 1.85 : floor * (b.h / stories) + 1.55);
        for (const side of [-1, 1]) {
          dummy.position.set(b.x + side * (b.w * 0.29), wy, b.z + b.d * 0.5 + 0.085);
          dummy.scale.set(1.16, 1.32, 0.14);
          dummy.updateMatrix();
          aptWinInst.setMatrixAt(wIdx++, dummy.matrix);

          dummy.position.set(b.x + side * (b.w * 0.29), wy, b.z - b.d * 0.5 - 0.085);
          dummy.updateMatrix();
          aptWinInst.setMatrixAt(wIdx++, dummy.matrix);

          dummy.position.set(b.x + b.w * 0.5 + 0.085, wy, b.z + side * (b.d * 0.27));
          dummy.scale.set(0.14, 1.32, 1.16);
          dummy.updateMatrix();
          aptWinInst.setMatrixAt(wIdx++, dummy.matrix);

          dummy.position.set(b.x - b.w * 0.5 - 0.085, wy, b.z + side * (b.d * 0.27));
          dummy.updateMatrix();
          aptWinInst.setMatrixAt(wIdx++, dummy.matrix);
        }
      }
    });

    for (const im of [
      aptBodyInst,
      aptTerraceInst,
      aptTankInst,
      aptSolarInst,
      aptDishInst,
      aptTrimInst,
      aptBalInst,
      aptRailInst,
      aptWinInst,
    ]) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      if (im === aptBodyInst) {
        im.castShadow = !isMobileDevice;
        im.receiveShadow = true;
      }
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  let homeTvScreen: THREE.Mesh | undefined;
  for (const shop of ENTERABLE_SHOPS) {
    const built = buildEnterableShopMesh(shop, anisotropy, stoneTexCache, brandTextures, sharedBuildingMats);
    scene.add(built.group);
    buildingRefs.push({ group: built.group, x: shop.x, z: shop.z, isTall: false });
    if (built.tvScreenMesh) {
      homeTvScreen = built.tvScreenMesh;
    }
  }

  // 8. Continuous Waving Turkish Flags (Habibi Neccar + Roundabouts + Civic Compounds)
  const flagTex = createTurkishFlagTexture(anisotropy);
  const turkishFlagMeshes: WavingFlagRef[] = [];
  const turkishFlagMesh = createWavingFlagMesh(5.2, 3.5, flagTex);
  turkishFlagMesh.position.set(150, getGroundHeight(150, 16) + 11.4, 16);
  scene.add(turkishFlagMesh);
  turkishFlagMeshes.push({ mesh: turkishFlagMesh, width: 5.2 });

  // 8b. Distinct Mosques (Camiler with Minarets, Abdesthane, WC & Walk-In Prayer Halls)
  for (const mosque of MOSQUES) {
    const mGroup = buildMosqueComplexMesh(mosque, anisotropy, sharedBuildingMats);
    scene.add(mGroup);
    buildingRefs.push({ group: mGroup, x: mosque.x, z: mosque.z, isTall: true });
  }

  // 8c. Köprübaşı Atatürk Heykeli Roundabout & Antakya Honda Kavşağı
  for (const rb of ROUNDABOUTS) {
    const rbGroup = buildRoundaboutMesh(rb, anisotropy, flagTex, interAsphaltBump, turkishFlagMeshes);
    scene.add(rbGroup);
  }

  // 8d. Vehicular Overpasses (Üst Geçit) & Dal-Çık Underpasses (Alt Geçit)
  for (const gp of GRADE_PASSES) {
    const gpGroup = buildGradePassMesh(gp, anisotropy, interAsphaltBump);
    scene.add(gpGroup);
  }

  // 8e. Hatay Civic Institutions, Hastane, İtfaiye, Orman, Karayolları, Belediye, Meclis, PTT, Car-Free Uzun Çarşı & Hal Pazar
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.25 });
  const awningStripeMatRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
  const awningStripeMatGold = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });
  const awningStripeMatBlue = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.65 });
  const awningStripeMatGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const stoneArcadeMat = new THREE.MeshStandardMaterial({ color: 0xd9c5a7, roughness: 0.78 });
  const steelTrussMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.4 });
  const kuyumcuVitrineMat = new THREE.MeshBasicMaterial({ map: createKuyumcuShowcaseTexture(anisotropy) });
  const telefoncuVitrineMat = new THREE.MeshBasicMaterial({ map: createTelefoncuShowcaseTexture(anisotropy) });
  const pttYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
  const pttNavyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  for (const lm of CIVIC_LANDMARKS) {
    const lGroup = new THREE.Group();
    const plazaMat = new THREE.MeshStandardMaterial({
      map: cobbleTex,
      roughness: 0.85,
      color: lm.kind === 'uzun_carsi_pazar' ? 0xe7d6bc : lm.kind === 'hal_pazar' ? 0xe2e8f0 : 0xf1ece0,
    });
    const courtyard = new THREE.Mesh(
      new THREE.PlaneGeometry(lm.compoundHw * 1.9, lm.compoundHd * 1.9),
      plazaMat
    );
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.set(lm.x, 0.095, lm.z);
    courtyard.receiveShadow = true;
    lGroup.add(courtyard);

    // Compound Flagpole with Continuous Waving Turkish Flag
    if (lm.hasTurkishFlag) {
      const fx =
        lm.kind === 'meclis'
          ? lm.x + 12
          : lm.kind === 'belediye'
          ? lm.x - 14
          : lm.kind === 'uzun_carsi_pazar'
          ? lm.x - 38
          : lm.x + 16;
      const fz =
        lm.kind === 'meclis'
          ? lm.z + 10
          : lm.kind === 'belediye'
          ? lm.z - 12
          : lm.kind === 'uzun_carsi_pazar'
          ? lm.z - 2
          : lm.kind === 'hastane' || lm.kind === 'itfaiye'
          ? lm.z - 10
          : lm.z + 10;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 11.5, 8), flagPoleMat);
      pole.position.set(fx, 5.75, fz);
      const tFlag = createWavingFlagMesh(3.4, 2.2, flagTex);
      tFlag.position.set(fx, 10.35, fz);
      turkishFlagMeshes.push({ mesh: tFlag, width: 3.4 });
      lGroup.add(pole, tFlag);
    }

    if (lm.kind === 'hastane') {
      const hSign = new THREE.Mesh(
        new THREE.BoxGeometry(22, 2.8, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'HATAY HASTANESİ', 'ACİL SERVİS · 112', '#ffffff', '#dc2626', '#991b1b'),
        })
      );
      hSign.position.set(lm.x, 16.5, lm.z + 0.8);
      const acilSign = new THREE.Mesh(
        new THREE.BoxGeometry(12, 1.7, 0.4),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'ACİL · 112', 'AMBULANS GİRİŞİ', '#dc2626', '#ffffff', '#ffffff'),
        })
      );
      acilSign.position.set(lm.x, 6.2, lm.z - 10.6);
      // Red Cross emblem on facade
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 0.35), awningStripeMatRed);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 0.35), awningStripeMatRed);
      crossV.position.set(lm.x, 11.5, lm.z + 0.6);
      crossH.position.set(lm.x, 11.5, lm.z + 0.6);
      // Ambulance bay apron pad
      const bayPad = new THREE.Mesh(
        new THREE.PlaneGeometry(11, 14),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      bayPad.rotation.x = -Math.PI / 2;
      bayPad.position.set(-272, 0.105, 74);
      lGroup.add(hSign, acilSign, crossV, crossH, bayPad);
    } else if (lm.kind === 'itfaiye') {
      const fSign = new THREE.Mesh(
        new THREE.BoxGeometry(22, 2.6, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'HATAY İTFAİYESİ · 110', 'BÜYÜKŞEHİR İTFAİYE DAİRESİ', '#991b1b', '#facc15', '#ffffff'),
        })
      );
      fSign.position.set(lm.x, 11.2, lm.z + 0.8);
      for (const bx of [-11, 0, 11]) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 0.35), steelTrussMat);
        door.position.set(lm.x + bx, 2.6, lm.z + 0.7);
        lGroup.add(door);
      }
      const bayPad = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 14),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
      );
      bayPad.rotation.x = -Math.PI / 2;
      bayPad.position.set(406, 0.105, 76);
      lGroup.add(fSign, bayPad);
    } else if (lm.kind === 'belediye') {
      const bSign = new THREE.Mesh(
        new THREE.BoxGeometry(24, 2.6, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'HATAY BÜYÜKŞEHİR BELEDİYESİ', 'T.C. ANTAKYA HİZMET BİNASI', '#1e3a8a', '#facc15', '#ffffff'),
        })
      );
      bSign.position.set(lm.x, 16.4, lm.z + 0.8);
      // Portico columns + courtyard fountain pool
      for (let cx = -14; cx <= 14; cx += 7) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6.2, 10), stoneArcadeMat);
        col.position.set(lm.x + cx, 3.1, lm.z + 0.2);
        lGroup.add(col);
      }
      const pool = new THREE.Mesh(
        new THREE.CylinderGeometry(4.0, 4.3, 0.45, 24),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.35 })
      );
      pool.position.set(lm.x, 0.3, lm.z - 12);
      lGroup.add(bSign, pool);
    } else if (lm.kind === 'meclis') {
      const mSign = new THREE.Mesh(
        new THREE.BoxGeometry(22, 2.4, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'TARİHİ MECLİS BİNASI', '1938 HATAY DEVLETİ MECLİSİ', '#7c2d12', '#fde047', '#fef3c7'),
        })
      );
      mSign.position.set(lm.x, 13.4, lm.z - 0.8);
      // Classic Antakya cut-stone arcade columns along south facade facing plaza
      for (let cx = -13; cx <= 13; cx += 6.5) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 6.0, 12), stoneArcadeMat);
        col.position.set(lm.x + cx, 3.0, lm.z - 0.4);
        lGroup.add(col);
      }
      lGroup.add(mSign);
    } else if (lm.kind === 'orman') {
      const oSign = new THREE.Mesh(
        new THREE.BoxGeometry(22, 2.5, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'ORMAN GENEL MÜDÜRLÜĞÜ', 'HATAY ORMAN BÖLGE MÜDÜRLÜĞÜ', '#14532d', '#bbf7d0', '#ffffff'),
        })
      );
      oSign.position.set(lm.x, 11.4, lm.z - 1.8);
      lGroup.add(oSign);
      // Dedicated forestry pine grove inside Orman compound
      const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
      const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.82 });
      for (let t = 0; t < 12; t++) {
        const px = lm.x - 42 + (t % 6) * 16;
        const pz = t < 6 ? lm.z - 18 : lm.z + 14;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 3.2, 6), pineTrunkMat);
        trunk.position.set(px, 1.6, pz);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 6.2, 7), pineLeafMat);
        cone.position.set(px, 5.2, pz);
        lGroup.add(trunk, cone);
      }
    } else if (lm.kind === 'karayollari') {
      const kSign = new THREE.Mesh(
        new THREE.BoxGeometry(24, 2.6, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'KARAYOLLARI GENEL MÜDÜRLÜĞÜ', 'HATAY YOL İŞLETME & BAKIM ŞUBESİ', '#ea580c', '#ffffff', '#ffffff'),
        })
      );
      kSign.position.set(lm.x, 11.8, lm.z - 3.6);
      // Highway entrance gantry arch
      const gantryLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.6, 0.6), steelTrussMat);
      gantryLeft.position.set(lm.x - 9, 2.8, lm.z + 36);
      const gantryRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.6, 0.6), steelTrussMat);
      gantryRight.position.set(lm.x + 9, 2.8, lm.z + 36);
      const gantryTop = new THREE.Mesh(
        new THREE.BoxGeometry(19, 1.4, 0.5),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'KARAYOLLARI 5. BÖLGE', 'TRAFİK & BAKIM MERKEZİ', '#1e3a8a', '#fb923c', '#ffffff'),
        })
      );
      gantryTop.position.set(lm.x, 5.4, lm.z + 36);
      lGroup.add(kSign, gantryLeft, gantryRight, gantryTop);
    } else if (lm.kind === 'ptt_merkez' || lm.kind === 'ptt_sube') {
      const isMerkez = lm.kind === 'ptt_merkez';
      const pSign = new THREE.Mesh(
        new THREE.BoxGeometry(isMerkez ? 18 : 14, 2.3, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(
            anisotropy,
            isMerkez ? 'PTT MERKEZ BİNASI' : 'PTT ŞUBESİ',
            'POSTA · KARGO · BANKA',
            '#facc15',
            '#1e3a8a',
            '#0f172a'
          ),
        })
      );
      pSign.position.set(lm.x, isMerkez ? 11.8 : 9.0, isMerkez ? lm.z + 5.2 : lm.z - 3.2);
      const pttCanopy = new THREE.Mesh(
        new THREE.BoxGeometry(isMerkez ? 14 : 11, 0.45, 2.4),
        pttNavyMat
      );
      pttCanopy.position.set(lm.x, 3.6, isMerkez ? lm.z + 6.2 : lm.z - 4.2);
      const postBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, 0.75), pttYellowMat);
      postBox.position.set(lm.x + 4.5, 0.68, isMerkez ? lm.z + 7.0 : lm.z - 5.2);
      lGroup.add(pSign, pttCanopy, postBox);
    } else if (lm.kind === 'uzun_carsi_pazar') {
      // Grand Car-Free Uzun Çarşı Entrance Gates (West & East) blocking vehicles cleanly while letting pedestrians stroll!
      const gateSignMat = new THREE.MeshBasicMaterial({
        map: createFacilitySignTexture(
          anisotropy,
          'TARİHİ UZUN ÇARŞI',
          'YAYA BÖLGESİ · KUYUMCULAR & TELEFONCULAR',
          '#7c2d12',
          '#fbbf24',
          '#fef3c7'
        ),
      });
      for (const gx of [259, 341]) {
        for (const gz of [-170, -160]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), stoneArcadeMat);
          pier.position.set(gx, 3.1, gz);
          lGroup.add(pier);
        }
        const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 12.2), gateSignMat);
        archBeam.position.set(gx, 6.1, -165);
        archBeam.rotation.y = Math.PI * 0.5;
        lGroup.add(archBeam);
        // Anti-car pedestrian bollards at entrance
        for (const bz of [-168.5, -166.2, -163.8, -161.5]) {
          const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.95, 8), steelTrussMat);
          bollard.position.set(gx - (gx === 259 ? 1.2 : -1.2), 0.48, bz);
          lGroup.add(bollard);
        }
      }
      // Vaulted stone arcade ribs & warm hanging bazaar lanterns over pedestrian street
      for (let ax = 266; ax <= 334; ax += 11.3) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 28), stoneArcadeMat);
        rib.position.set(ax, 6.7, -165);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), lanternGlowMat);
        lantern.position.set(ax, 5.95, -165);
        lGroup.add(rib, lantern);
      }
      // Kuyumcular, Hatay Telefoncular & Esnaf Storefront Vitrines + Awnings
      for (const shop of UZUN_CARSI_SHOPS) {
        const faceDir = shop.facing === 'south' ? 1 : -1;
        const frontZ = shop.z + faceDir * (shop.d * 0.5 + 0.14);
        const bgHex =
          shop.subCategory === 'kuyumcu'
            ? '#78350f'
            : shop.subCategory === 'telefoncu'
            ? '#0c4a6e'
            : '#14532d';
        const borderHex =
          shop.subCategory === 'kuyumcu'
            ? '#fde047'
            : shop.subCategory === 'telefoncu'
            ? '#38bdf8'
            : '#fdba74';
        const signMesh = new THREE.Mesh(
          new THREE.BoxGeometry(shop.w * 0.9, 1.35, 0.25),
          new THREE.MeshBasicMaterial({ map: createSignTexture(shop.label, bgHex, borderHex, anisotropy) })
        );
        signMesh.position.set(shop.x, 4.35, frontZ);
        if (faceDir < 0) signMesh.rotation.y = Math.PI;

        const awningMat =
          shop.subCategory === 'kuyumcu'
            ? awningStripeMatGold
            : shop.subCategory === 'telefoncu'
            ? awningStripeMatBlue
            : shop.awningColor === 0x15803d
            ? awningStripeMatGreen
            : awningStripeMatRed;
        const awning = new THREE.Mesh(new THREE.BoxGeometry(shop.w * 0.92, 0.22, 1.85), awningMat);
        awning.position.set(shop.x, 3.45, shop.z + faceDir * (shop.d * 0.5 + 0.85));
        awning.rotation.x = faceDir * 0.25;

        const vitrineMat =
          shop.subCategory === 'kuyumcu'
            ? kuyumcuVitrineMat
            : shop.subCategory === 'telefoncu'
            ? telefoncuVitrineMat
            : new THREE.MeshBasicMaterial({ map: brandTextures.crates[Math.abs(Math.round(shop.x)) % 4] });
        const vitrine = new THREE.Mesh(new THREE.PlaneGeometry(shop.w * 0.72, 2.2), vitrineMat);
        vitrine.position.set(shop.x, 1.65, shop.z + faceDir * (shop.d * 0.5 + 0.08));
        if (faceDir < 0) vitrine.rotation.y = Math.PI;
        lGroup.add(signMesh, awning, vitrine);
      }
    } else if (lm.kind === 'hal_pazar') {
      // Hatay Yaş Sebze Meyve Hali Main Hall Sign + Open-Air Market Shed Canopies + Colorful Produce Crates
      const halSign = new THREE.Mesh(
        new THREE.BoxGeometry(28, 2.8, 0.45),
        new THREE.MeshBasicMaterial({
          map: createFacilitySignTexture(anisotropy, 'HATAY HAL PAZARI', 'YAŞ SEBZE · MEYVE · TAZE ÜRÜN', '#15803d', '#fde047', '#ffffff'),
        })
      );
      halSign.position.set(lm.x, 8.2, -184);
      lGroup.add(halSign);

      for (const rowZ of [-173, -145]) {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(66, 0.22, 5.8), steelTrussMat);
        canopy.position.set(-300, 3.6, rowZ);
        lGroup.add(canopy);
        [-326, -308, -292, -274].forEach((sx, idx) => {
          const crateA = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.9, 1.1),
            new THREE.MeshStandardMaterial({ map: brandTextures.crates[idx % 4], roughness: 0.75 })
          );
          crateA.position.set(sx - 1.6, 0.55, rowZ + (rowZ < -160 ? 2.1 : -2.1));
          const crateB = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.9, 1.1),
            new THREE.MeshStandardMaterial({ map: brandTextures.crates[(idx + 1) % 4], roughness: 0.75 })
          );
          crateB.position.set(sx + 1.6, 0.55, rowZ + (rowZ < -160 ? 2.1 : -2.1));
          lGroup.add(crateA, crateB);
        });
      }
    }

    scene.add(lGroup);
    buildingRefs.push({ group: lGroup, x: lm.x, z: lm.z, isTall: lm.kind === 'hastane' || lm.kind === 'belediye' });
  }

  // 9. Sanayi Repair & Paint Glowing Archway
  const sanayiRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.8, 0.24, 10, 28, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
  );
  sanayiRing.position.set(SANAYI_ZONE.pos.x, 0.2, SANAYI_ZONE.pos.z);
  scene.add(sanayiRing);

  // 10. Turkish Branded Street Stalls & Beverage Coolers (distance-culled)
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.65 });
  const greenUmbrellaMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.78 });
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.2 });

  for (const stall of FOOD_STALLS) {
    const sy = getGroundHeight(stall.pos.x, stall.pos.z);
    const sGroup = new THREE.Group();
    sGroup.position.set(stall.pos.x, sy, stall.pos.z);

    if (stall.brandTag === 'sariyer') {
      const cooler = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.85, 0.85),
        new THREE.MeshStandardMaterial({ map: brandTextures.sariyer, emissive: 0x3b0707, emissiveIntensity: 0.35 })
      );
      cooler.position.y = 0.94;
      sGroup.add(cooler);
    } else if (stall.brandTag === 'uludag') {
      const cooler = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.85, 0.85),
        new THREE.MeshStandardMaterial({ map: brandTextures.uludag, emissive: 0x052e16, emissiveIntensity: 0.35 })
      );
      cooler.position.y = 0.94;
      sGroup.add(cooler);
    } else if (stall.brandTag === 'manav') {
      const crate1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.85, 1.0),
        new THREE.MeshStandardMaterial({ map: brandTextures.crates[0], roughness: 0.75 })
      );
      crate1.position.set(-0.72, 0.45, 0);
      const crate2 = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.85, 1.0),
        new THREE.MeshStandardMaterial({ map: brandTextures.crates[1], roughness: 0.75 })
      );
      crate2.position.set(0.72, 0.45, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), poleMat);
      pole.position.set(0, 1.35, -0.35);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.55, 8), greenUmbrellaMat);
      canopy.position.set(0, 2.75, -0.35);
      sGroup.add(crate1, crate2, pole, canopy);
    } else {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.1), counterMat);
      counter.position.y = 0.5;
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.1, 16), trayMat);
      tray.position.set(0, 1.05, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), poleMat);
      pole.position.set(0.8, 1.4, -0.3);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.6, 8), umbrellaMat);
      canopy.position.set(0.8, 2.8, -0.3);
      sGroup.add(counter, tray, pole, canopy);
    }

    scene.add(sGroup);
    cullableProps.push({ group: sGroup, x: stall.pos.x, z: stall.pos.z, isTall: false });
  }

  // 11. Instanced Citywide Trees (Palms, Olives & Shade Trees), Park Benches, Trash Bins & Wooden Gazebos (Ahşap Çardaklar)
  const palmTrees = PARK_TREES.filter((t) => t.kind === 'palm');
  const oliveTrees = PARK_TREES.filter((t) => t.kind === 'olive');
  const shadeTrees = PARK_TREES.filter((t) => t.kind === 'shade');

  const barkTex = createTreeBarkTexture(anisotropy);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x9c7b56,
    map: barkTex,
    roughness: 0.9,
    envMapIntensity: 0.35,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x42873d,
    roughness: 0.68,
    envMapIntensity: 0.48,
  });

  if (palmTrees.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.36, 6.2, 7);
    trunkGeo.translate(0, 3.1, 0);
    // Tapered, gracefully drooping palm frond mesh
    const frondGeo = new THREE.BoxGeometry(0.66, 0.09, 3.15, 1, 1, 6);
    frondGeo.translate(0, 0, 1.56);
    const fPos = frondGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const z = fPos.getZ(i);
      const t = Math.max(0, Math.min(1, z / 3.15));
      fPos.setX(i, fPos.getX(i) * (1 - t * 0.72));
      fPos.setY(i, fPos.getY(i) * (1 - t * 0.45) - t * t * 0.88);
    }
    frondGeo.computeVertexNormals();

    const frondsPerPalm = 10;
    const palmTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmTrees.length);
    const palmCrowns = new THREE.InstancedMesh(frondGeo, frondMat, palmTrees.length * frondsPerPalm);
    const frondDummy = new THREE.Object3D();

    palmTrees.forEach((pt, idx) => {
      const py = getGroundHeight(pt.x, pt.z);
      dummy.position.set(pt.x, py, pt.z);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.set(pt.scale, pt.scale, pt.scale);
      dummy.updateMatrix();
      palmTrunks.setMatrixAt(idx, dummy.matrix);

      tint.setHSL(0.31 + ((idx % 5) - 2) * 0.015, 0.48, 0.36 + (idx % 3) * 0.04);
      // 6 outer drooping fronds + 4 inner upright fronds
      for (let f = 0; f < 6; f++) {
        const fIdx = idx * frondsPerPalm + f;
        frondDummy.position.set(pt.x, py + 6.1 * pt.scale, pt.z);
        frondDummy.rotation.set(0.36, idx * 1.1 + (f * Math.PI) / 3, 0, 'YXZ');
        frondDummy.scale.set(pt.scale, pt.scale, pt.scale);
        frondDummy.updateMatrix();
        palmCrowns.setMatrixAt(fIdx, frondDummy.matrix);
        palmCrowns.setColorAt(fIdx, tint);
      }
      for (let f = 0; f < 4; f++) {
        const fIdx = idx * frondsPerPalm + 6 + f;
        frondDummy.position.set(pt.x, py + 6.22 * pt.scale, pt.z);
        frondDummy.rotation.set(-0.22, idx * 1.1 + 0.4 + (f * Math.PI) / 2, 0, 'YXZ');
        frondDummy.scale.set(pt.scale * 0.82, pt.scale * 0.82, pt.scale * 0.82);
        frondDummy.updateMatrix();
        palmCrowns.setMatrixAt(fIdx, frondDummy.matrix);
        palmCrowns.setColorAt(fIdx, tint);
      }
    });
    palmTrunks.instanceMatrix.needsUpdate = true;
    palmCrowns.instanceMatrix.needsUpdate = true;
    if (palmCrowns.instanceColor) palmCrowns.instanceColor.needsUpdate = true;
    palmTrunks.castShadow = !isMobileDevice;
    palmCrowns.castShadow = !isMobileDevice;
    palmTrunks.computeBoundingSphere();
    palmCrowns.computeBoundingSphere();
    scene.add(palmTrunks, palmCrowns);
  }

  if (oliveTrees.length > 0) {
    const oTrunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.5, 6);
    oTrunkGeo.translate(0, 1.25, 0);
    const oLobeA = new THREE.DodecahedronGeometry(1.55, 1);
    oLobeA.translate(-0.55, 3.05, 0.25);
    const oLobeB = new THREE.DodecahedronGeometry(1.45, 1);
    oLobeB.translate(0.65, 3.15, -0.35);
    const oLobeC = new THREE.DodecahedronGeometry(1.35, 1);
    oLobeC.translate(0.0, 3.75, 0.1);
    const oFoliageGeo = mergeNonIndexedGeometries([oLobeA, oLobeB, oLobeC]);
    const oFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x739854,
      roughness: 0.78,
      envMapIntensity: 0.44,
      flatShading: true,
    });
    const oliveTrunks = new THREE.InstancedMesh(oTrunkGeo, trunkMat, oliveTrees.length);
    const oliveCrowns = new THREE.InstancedMesh(oFoliageGeo, oFoliageMat, oliveTrees.length);

    oliveTrees.forEach((ot, idx) => {
      const oy = getGroundHeight(ot.x, ot.z);
      dummy.position.set(ot.x, oy, ot.z);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.set(ot.scale, ot.scale * 0.95, ot.scale);
      dummy.updateMatrix();
      oliveTrunks.setMatrixAt(idx, dummy.matrix);
      oliveCrowns.setMatrixAt(idx, dummy.matrix);
      tint.setHSL(0.25 + ((idx % 4) - 1.5) * 0.02, 0.38, 0.44 + (idx % 3) * 0.03);
      oliveCrowns.setColorAt(idx, tint);
    });
    oliveTrunks.instanceMatrix.needsUpdate = true;
    oliveCrowns.instanceMatrix.needsUpdate = true;
    if (oliveCrowns.instanceColor) oliveCrowns.instanceColor.needsUpdate = true;
    oliveTrunks.castShadow = !isMobileDevice;
    oliveCrowns.castShadow = !isMobileDevice;
    oliveTrunks.computeBoundingSphere();
    oliveCrowns.computeBoundingSphere();
    scene.add(oliveTrunks, oliveCrowns);
  }

  if (shadeTrees.length > 0) {
    const sTrunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 3.1, 6);
    sTrunkGeo.translate(0, 1.55, 0);
    const sLobeA = new THREE.DodecahedronGeometry(1.75, 1);
    sLobeA.translate(-0.6, 3.9, 0.3);
    const sLobeB = new THREE.DodecahedronGeometry(1.65, 1);
    sLobeB.translate(0.65, 4.0, -0.3);
    const sLobeC = new THREE.DodecahedronGeometry(1.55, 1);
    sLobeC.translate(0.0, 4.7, 0.05);
    const sFoliageGeo = mergeNonIndexedGeometries([sLobeA, sLobeB, sLobeC]);
    const sFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x458e46,
      roughness: 0.78,
      envMapIntensity: 0.44,
      flatShading: true,
    });
    const shadeTrunks = new THREE.InstancedMesh(sTrunkGeo, trunkMat, shadeTrees.length);
    const shadeCrowns = new THREE.InstancedMesh(sFoliageGeo, sFoliageMat, shadeTrees.length);

    shadeTrees.forEach((st, idx) => {
      const sy = getGroundHeight(st.x, st.z);
      dummy.position.set(st.x, sy, st.z);
      dummy.rotation.set(0, idx * 1.2, 0);
      dummy.scale.set(st.scale, st.scale, st.scale);
      dummy.updateMatrix();
      shadeTrunks.setMatrixAt(idx, dummy.matrix);
      shadeCrowns.setMatrixAt(idx, dummy.matrix);
      tint.setHSL(0.30 + ((idx % 5) - 2) * 0.015, 0.48, 0.38 + (idx % 3) * 0.04);
      shadeCrowns.setColorAt(idx, tint);
    });
    shadeTrunks.instanceMatrix.needsUpdate = true;
    shadeCrowns.instanceMatrix.needsUpdate = true;
    if (shadeCrowns.instanceColor) shadeCrowns.instanceColor.needsUpdate = true;
    shadeTrunks.castShadow = !isMobileDevice;
    shadeCrowns.castShadow = !isMobileDevice;
    shadeTrunks.computeBoundingSphere();
    shadeCrowns.computeBoundingSphere();
    scene.add(shadeTrunks, shadeCrowns);
  }

  // 11b. Instanced Park Benches (Wood Seat + Backrest + Iron Frame)
  if (PARK_BENCHES.length > 0) {
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.76 });
    const benchIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 });
    const seatGeo = new THREE.BoxGeometry(1.9, 0.08, 0.52);
    const backGeo = new THREE.BoxGeometry(1.9, 0.46, 0.08);
    const legGeo = new THREE.BoxGeometry(0.1, 0.45, 0.5);

    const benchSeatInst = new THREE.InstancedMesh(seatGeo, benchWoodMat, PARK_BENCHES.length);
    const benchBackInst = new THREE.InstancedMesh(backGeo, benchWoodMat, PARK_BENCHES.length);
    const benchLegInst = new THREE.InstancedMesh(legGeo, benchIronMat, PARK_BENCHES.length * 2);

    PARK_BENCHES.forEach((bn, idx) => {
      const by = getGroundHeight(bn.x, bn.z);
      const fwdX = Math.sin(bn.rotY);
      const fwdZ = Math.cos(bn.rotY);
      const rightX = Math.cos(bn.rotY);
      const rightZ = -Math.sin(bn.rotY);

      dummy.position.set(bn.x, by + 0.46, bn.z);
      dummy.rotation.set(0, bn.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      benchSeatInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(bn.x - fwdX * 0.24, by + 0.72, bn.z - fwdZ * 0.24);
      dummy.rotation.set(-0.14, bn.rotY, 0, 'YXZ');
      dummy.updateMatrix();
      benchBackInst.setMatrixAt(idx, dummy.matrix);

      for (let side = 0; side < 2; side++) {
        const s = side === 0 ? -0.78 : 0.78;
        dummy.position.set(bn.x + rightX * s, by + 0.225, bn.z + rightZ * s);
        dummy.rotation.set(0, bn.rotY, 0);
        dummy.updateMatrix();
        benchLegInst.setMatrixAt(idx * 2 + side, dummy.matrix);
      }
    });
    for (const im of [benchSeatInst, benchBackInst, benchLegInst]) {
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  // 11c. Instanced Municipal Trash Bins (Green Cylinder + Silver Hood)
  if (TRASH_BINS.length > 0) {
    const binBodyGeo = new THREE.CylinderGeometry(0.24, 0.21, 0.76, 10);
    binBodyGeo.translate(0, 0.38, 0);
    const binLidGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.14, 10);
    binLidGeo.translate(0, 0.82, 0);
    const binBodyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
    const binLidMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.6 });

    const binBodyInst = new THREE.InstancedMesh(binBodyGeo, binBodyMat, TRASH_BINS.length);
    const binLidInst = new THREE.InstancedMesh(binLidGeo, binLidMat, TRASH_BINS.length);
    TRASH_BINS.forEach((tb, idx) => {
      const ty = getGroundHeight(tb.x, tb.z);
      dummy.position.set(tb.x, ty, tb.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      binBodyInst.setMatrixAt(idx, dummy.matrix);
      binLidInst.setMatrixAt(idx, dummy.matrix);
    });
    binBodyInst.instanceMatrix.needsUpdate = true;
    binLidInst.instanceMatrix.needsUpdate = true;
    binBodyInst.computeBoundingSphere();
    binLidInst.computeBoundingSphere();
    scene.add(binBodyInst, binLidInst);
  }

  // 11d. Instanced Wooden Park Gazebos (Ahşap Çardaklar: 4 Posts + Pyramidal Cedar Roof + Picnic Table)
  if (WOODEN_GAZEBOS.length > 0) {
    const gazeboWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.78 });
    const gazeboRoofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
    const postGeo = new THREE.BoxGeometry(0.22, 2.7, 0.22);
    const gRoofGeo = new THREE.ConeGeometry(3.15, 1.35, 4);
    const picnicGeo = new THREE.BoxGeometry(1.75, 0.74, 0.95);

    const gPostInst = new THREE.InstancedMesh(postGeo, gazeboWoodMat, WOODEN_GAZEBOS.length * 4);
    const gRoofInst = new THREE.InstancedMesh(gRoofGeo, gazeboRoofMat, WOODEN_GAZEBOS.length);
    const gTableInst = new THREE.InstancedMesh(picnicGeo, gazeboWoodMat, WOODEN_GAZEBOS.length);

    let gpIdx = 0;
    WOODEN_GAZEBOS.forEach((gz, idx) => {
      const gy = getGroundHeight(gz.x, gz.z);
      dummy.position.set(gz.x, gy + 3.25, gz.z);
      dummy.rotation.set(0, gz.rotY + Math.PI / 4, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      gRoofInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(gz.x, gy + 0.37, gz.z);
      dummy.rotation.set(0, gz.rotY, 0);
      dummy.updateMatrix();
      gTableInst.setMatrixAt(idx, dummy.matrix);

      const c = Math.cos(gz.rotY);
      const s = Math.sin(gz.rotY);
      for (const lx of [-1.75, 1.75]) {
        for (const lz of [-1.75, 1.75]) {
          const wx = gz.x + lx * c + lz * s;
          const wz = gz.z - lx * s + lz * c;
          dummy.position.set(wx, gy + 1.35, wz);
          dummy.rotation.set(0, gz.rotY, 0);
          dummy.updateMatrix();
          gPostInst.setMatrixAt(gpIdx++, dummy.matrix);
        }
      }
    });
    for (const im of [gPostInst, gRoofInst, gTableInst]) {
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = !isMobileDevice;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  // 12. Active Mission / Checkpoint Beacon Group
  const beaconGroup = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.18, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
  );
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.25;
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.5, 16, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconBeam.position.y = 8;
  beaconGroup.add(beaconRing, beaconBeam);
  beaconGroup.visible = false;
  scene.add(beaconGroup);

  // 13. Signalized Intersections: Traffic Lights (Kırmızı/Sarı/Yeşil) + MOBESE Camera Poles
  const nsSignals: TrafficSignalBulbRefs[] = [];
  const ewSignals: TrafficSignalBulbRefs[] = [];
  const mobeseLeds: THREE.Mesh[] = [];

  const steelPoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.32 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.2 });
  const camBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.2 });
  const camLensMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.1, metalness: 0.9 });
  const mobeseSignTex = createMobeseSignTexture(anisotropy);
  const mobeseSignMat = new THREE.MeshStandardMaterial({ map: mobeseSignTex, roughness: 0.4 });

  const buildSignalHead = (rotY: number, list: TrafficSignalBulbRefs[]): THREE.Group => {
    const headGrp = new THREE.Group();
    headGrp.rotation.y = rotY;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.12, 0.34), housingMat);
    headGrp.add(box);

    const mkBulb = (hex: number, y: number) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.15, roughness: 0.25 })
      );
      m.position.set(0, y, 0.17);
      headGrp.add(m);
      return m;
    };
    const red = mkBulb(0xef4444, 0.34);
    const yellow = mkBulb(0xfacc15, 0.0);
    const green = mkBulb(0x22c55e, -0.34);
    list.push({ red, yellow, green });
    return headGrp;
  };

  for (const inter of TRAFFIC_INTERSECTIONS) {
    const corners: [number, number, number][] = [
      [inter.x + inter.halfWidthX + 1.2, inter.z - inter.halfWidthZ - 1.2, 1],
      [inter.x - inter.halfWidthX - 1.2, inter.z + inter.halfWidthZ + 1.2, -1],
    ];

    for (const [cx, cz, signDir] of corners) {
      // A. Trafik Lambası Cantilever Pole
      const tlGroup = new THREE.Group();
      tlGroup.position.set(cx, 0, cz);
      const vPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 5.5, 10), steelPoleMat);
      vPole.position.y = 2.75;
      tlGroup.add(vPole);

      // Horizontal arm extending slightly over sidewalk edge
      const hArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.4, 8), steelPoleMat);
      hArm.rotation.z = Math.PI / 2;
      hArm.position.set(-signDir * 1.1, 5.2, 0);
      tlGroup.add(hArm);

      // Signal head on vertical pole (for N/S oncoming traffic) + signal head on cantilever (for E/W)
      const nsHead = buildSignalHead(signDir > 0 ? Math.PI : 0, nsSignals);
      nsHead.position.set(0, 4.1, 0.18 * signDir);
      const ewHead = buildSignalHead(signDir > 0 ? -Math.PI / 2 : Math.PI / 2, ewSignals);
      ewHead.position.set(-signDir * 2.0, 5.1, 0);
      tlGroup.add(nsHead, ewHead);
      scene.add(tlGroup);

      // B. MOBESE Surveillance Pole right beside the Traffic Light
      const mobGroup = new THREE.Group();
      mobGroup.position.set(cx + signDir * 1.9, 0, cz - signDir * 0.4);
      const mPole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 6.7, 10), steelPoleMat);
      mPole.position.y = 3.35;
      mobGroup.add(mPole);

      // Electrical cabinet box
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.34), camBodyMat);
      cabinet.position.set(0, 1.5, 0.22 * signDir);
      mobGroup.add(cabinet);

      // Blue MOBESE 31 sign plate
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.08), mobeseSignMat);
      signBoard.position.set(0, 3.6, 0.14 * signDir);
      if (signDir < 0) signBoard.rotation.y = Math.PI;
      mobGroup.add(signBoard);

      // Top camera cross-arm + 2 ANPR bullet cameras + 1 dome PTZ camera + LEDs
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.09), steelPoleMat);
      crossBar.position.y = 6.55;
      mobGroup.add(crossBar);

      for (const camX of [-0.55, 0.55]) {
        const camPivot = new THREE.Group();
        camPivot.position.set(camX, 6.62, 0);
        camPivot.rotation.x = 0.28;
        camPivot.rotation.y = camX < 0 ? -0.35 : 0.35;
        if (signDir > 0) camPivot.rotation.y += Math.PI;

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.52), camBodyMat);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10), camLensMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.z = 0.28;
        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 6, 6),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0xef4444, emissiveIntensity: 1.5 })
        );
        led.position.set(0.07, 0.08, 0.26);
        mobeseLeds.push(led);
        camPivot.add(body, lens, led);
        mobGroup.add(camPivot);
      }

      const domeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8), steelPoleMat);
      domeStem.position.y = 6.38;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), camLensMat);
      dome.position.y = 6.22;
      mobGroup.add(domeStem, dome);
      scene.add(mobGroup);
    }
  }

  // 14. Turkish Outdoor Cafe Tables, Chairs, Tea Glasses, Food Plates & Shade Umbrellas
  const cafeWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.72 });
  const chairSeatMat = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.78 });
  const teaLiquidMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.15, metalness: 0.1 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  const foodPlateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
  const tableTopGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.07, 14);
  const tableLegGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.76, 8);
  const chairSeatGeo = new THREE.BoxGeometry(0.46, 0.06, 0.46);
  const chairBackGeo = new THREE.BoxGeometry(0.46, 0.46, 0.06);
  const chairLegGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.44, 6);
  const teaGlassGeo = new THREE.CylinderGeometry(0.04, 0.03, 0.11, 8);
  const saucerGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.02, 8);
  const plateGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.03, 10);

  for (const cluster of CAFE_CLUSTERS) {
    for (const tbl of cluster.tables) {
      const ty = getGroundHeight(tbl.x, tbl.z);
      const tGroup = new THREE.Group();
      tGroup.position.set(tbl.x, ty, tbl.z);

      const top = new THREE.Mesh(tableTopGeo, cafeWoodMat);
      top.position.y = 0.76;
      const leg = new THREE.Mesh(tableLegGeo, poleMat);
      leg.position.y = 0.38;
      tGroup.add(top, leg);

      // Umbrella mast & canopy
      const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.55, 8), poleMat);
      uPole.position.y = 1.28;
      const uCanopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.48, 0.48, 8),
        new THREE.MeshStandardMaterial({ color: tbl.umbrellaColor, roughness: 0.65 })
      );
      uCanopy.position.y = 2.55;
      tGroup.add(uPole, uCanopy);

      // Turkish İnce Belli Tea Glasses + Saucers & Food Plates
      for (const [gx, gz] of [
        [0, -0.34],
        [0, 0.34],
        [-0.34, 0],
        [0.34, 0],
      ]) {
        const saucer = new THREE.Mesh(saucerGeo, porcelainMat);
        saucer.position.set(gx, 0.805, gz);
        const glass = new THREE.Mesh(teaGlassGeo, teaLiquidMat);
        glass.position.set(gx, 0.86, gz);
        tGroup.add(saucer, glass);
      }

      if (tbl.hasFood) {
        const p1 = new THREE.Mesh(plateGeo, porcelainMat);
        p1.position.set(-0.16, 0.81, 0.14);
        const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 10), foodPlateMat);
        f1.position.set(-0.16, 0.83, 0.14);
        const p2 = new THREE.Mesh(plateGeo, porcelainMat);
        p2.position.set(0.16, 0.81, -0.14);
        const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 10), foodPlateMat);
        f2.position.set(0.16, 0.83, -0.14);
        tGroup.add(p1, f1, p2, f2);
      }

      // 4 Chairs facing table
      for (const [ox, oz, ry] of [
        [0, -1.25, 0],
        [0, 1.25, Math.PI],
        [-1.25, 0, Math.PI * 0.5],
        [1.25, 0, -Math.PI * 0.5],
      ]) {
        const ch = new THREE.Group();
        ch.position.set(ox, 0, oz);
        ch.rotation.y = ry;
        const seat = new THREE.Mesh(chairSeatGeo, chairSeatMat);
        seat.position.y = 0.44;
        const back = new THREE.Mesh(chairBackGeo, chairSeatMat);
        back.position.set(0, 0.68, -0.2);
        ch.add(seat, back);
        for (const [lx, lz] of [
          [-0.18, -0.18],
          [0.18, -0.18],
          [-0.18, 0.18],
          [0.18, 0.18],
        ]) {
          const cl = new THREE.Mesh(chairLegGeo, poleMat);
          cl.position.set(lx, 0.22, lz);
          ch.add(cl);
        }
        tGroup.add(ch);
      }

      scene.add(tGroup);
      cullableProps.push({ group: tGroup, x: tbl.x, z: tbl.z, isTall: false });
    }

    // Add glowing evening entertainment neon sign & string lights above each cafe/lounge plaza
    const firstTbl = cluster.tables[0];
    if (firstTbl) {
      const neonColors = ['#f43f5e', '#f59e0b', '#38bdf8', '#22c55e', '#a855f7'];
      const nHex = neonColors[neonMats.length % neonColors.length];
      const nTex = createNeonSignTexture(cluster.name.toUpperCase(), nHex, anisotropy);
      const nMat = new THREE.MeshStandardMaterial({
        map: nTex,
        emissive: new THREE.Color(nHex),
        emissiveMap: nTex,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      });
      neonMats.push(nMat);

      const nGroup = new THREE.Group();
      const ny = getGroundHeight(firstTbl.x, firstTbl.z);
      nGroup.position.set(firstTbl.x, ny, firstTbl.z);
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.6, 6), poleMat);
      pL.position.set(-2.1, 1.8, -1.8);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.6, 6), poleMat);
      pR.position.set(2.1, 1.8, -1.8);
      const nBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.92, 0.14), nMat);
      nBoard.position.set(0, 3.45, -1.8);
      nGroup.add(pL, pR, nBoard);
      scene.add(nGroup);
      cullableProps.push({ group: nGroup, x: firstTbl.x, z: firstTbl.z, isTall: false });
    }
  }

  // 15. Blue/White Turkish Street Name Corner Signs (Cadde & Sokak Tabelaları)
  const streetSignSpots: { x: number; z: number; name: string; rotY: number }[] = [
    { x: 29.0, z: 6.6, name: 'Atatürk Caddesi', rotY: 0 },
    { x: 13.4, z: -7.2, name: 'Volkan Caddesi', rotY: Math.PI * 0.5 },
    { x: 88.4, z: 6.8, name: 'Hakan Sokak', rotY: Math.PI * 0.5 },
    { x: 131.5, z: 6.8, name: 'Deniz Bulvarı', rotY: Math.PI * 0.5 },
    { x: 29.0, z: -53.2, name: 'Cumhuriyet Bulvarı', rotY: 0 },
    { x: 29.0, z: 66.8, name: 'Harbiye Caddesi', rotY: 0 },
    { x: -139.2, z: 6.8, name: 'Hürriyet Caddesi', rotY: Math.PI * 0.5 },
  ];
  const sPostGeo = new THREE.CylinderGeometry(0.05, 0.06, 3.6, 8);
  const sPlateGeo = new THREE.BoxGeometry(1.9, 0.46, 0.07);
  for (const sp of streetSignSpots) {
    const sg = new THREE.Group();
    sg.position.set(sp.x, getGroundHeight(sp.x, sp.z), sp.z);
    sg.rotation.y = sp.rotY;
    const post = new THREE.Mesh(sPostGeo, steelPoleMat);
    post.position.y = 1.8;
    const tex = createStreetSignTexture(sp.name, anisotropy);
    const board = new THREE.Mesh(sPlateGeo, new THREE.MeshBasicMaterial({ map: tex }));
    board.position.y = 3.35;
    sg.add(post, board);
    scene.add(sg);
    cullableProps.push({ group: sg, x: sp.x, z: sp.z, isTall: false });
  }

  // 16. Turkish Traffic & Speed Limit Signs (Hız Limiti, Yaya Geçidi, Dur, Radar)
  const signMatCache = new Map<string, THREE.MeshBasicMaterial>();
  const signPostGeo = new THREE.CylinderGeometry(0.045, 0.055, 3.2, 8);
  const discSignGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18);
  discSignGeo.rotateX(Math.PI / 2);
  const octSignGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.05, 8);
  octSignGeo.rotateX(Math.PI / 2);
  const sqSignGeo = new THREE.BoxGeometry(0.82, 0.82, 0.06);

  for (const ts of TRAFFIC_SIGNS) {
    if (!signMatCache.has(ts.kind)) {
      const tex = createTrafficSignTexture(ts.kind, anisotropy);
      signMatCache.set(ts.kind, new THREE.MeshBasicMaterial({ map: tex }));
    }
    const sg = new THREE.Group();
    sg.position.set(ts.x, getGroundHeight(ts.x, ts.z), ts.z);
    sg.rotation.y = ts.rotY;

    const post = new THREE.Mesh(signPostGeo, steelPoleMat);
    post.position.y = 1.6;
    const plateGeo =
      ts.kind === 'dur' ? octSignGeo : ts.kind === 'yaya' || ts.kind === 'radar' ? sqSignGeo : discSignGeo;
    const plate = new THREE.Mesh(plateGeo, signMatCache.get(ts.kind)!);
    plate.position.y = 3.05;
    sg.add(post, plate);
    scene.add(sg);
    cullableProps.push({ group: sg, x: ts.x, z: ts.z, isTall: false });
  }

  // 17. Citywide Streetlight Poles & Warm Illuminated Globes (InstancedMesh across 2.3 km streets)
  const streetLampPositions: StreetLampPos[] = [];
  for (const xr of xRoads) {
    if (Math.abs(xr.coord) > 960) continue;
    for (let sx = -960; sx <= 960; sx += 64) {
      if (sx > -20 && sx < 8) continue;
      streetLampPositions.push({ x: sx, z: xr.coord + (sx % 128 === 0 ? xr.halfWidth + 1.0 : -(xr.halfWidth + 1.0)) });
    }
  }
  for (const zr of zRoads) {
    if (Math.abs(zr.coord) > 960) continue;
    for (let sz = -900; sz <= 900; sz += 72) {
      let nearInter = false;
      for (const xr of xRoads) {
        if (Math.abs(sz - xr.coord) < 14) {
          nearInter = true;
          break;
        }
      }
      if (nearInter) continue;
      streetLampPositions.push({ x: zr.coord + (sz % 144 === 0 ? zr.halfWidth + 1.0 : -(zr.halfWidth + 1.0)), z: sz });
    }
  }

  const lampPoleGeo = new THREE.CylinderGeometry(0.08, 0.12, 5.2, 6);
  lampPoleGeo.translate(0, 2.6, 0);
  const lampBulbGeo = new THREE.SphereGeometry(0.32, 8, 6);
  lampBulbGeo.translate(0, 5.25, 0);

  const lampPoleInst = new THREE.InstancedMesh(lampPoleGeo, railMat, streetLampPositions.length);
  const lampBulbInst = new THREE.InstancedMesh(lampBulbGeo, streetLampBulbMat, streetLampPositions.length);
  streetLampPositions.forEach((lp, idx) => {
    const ly = getGroundHeight(lp.x, lp.z);
    dummy.position.set(lp.x, ly, lp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleInst.setMatrixAt(idx, dummy.matrix);
    lampBulbInst.setMatrixAt(idx, dummy.matrix);
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  scene.add(lampPoleInst, lampBulbInst);

  void shadowTex;

  const windowMats: THREE.MeshStandardMaterial[] = [
    sharedWindowMat,
    ...Array.from(sharedBuildingMats.modernGlassMats.values()),
  ];

  return {
    skyMat,
    skyDome,
    turkishFlagMesh,
    turkishFlagMeshes,
    riverWaterMesh,
    seaWaterMesh,
    waterfallMesh,
    waterRippleTex,
    beaconGroup,
    nsSignals,
    ewSignals,
    mobeseLeds,
    windowMats,
    neonMats,
    streetLampBulbMat,
    streetLampPositions,
    buildingRefs,
    cullableProps,
    homeTvScreen,
  };
}

export function resetModelCaches(): void {
  cachedCharGeos = null;
  cachedCharMats.clear();
  cachedCharShadowMat = null;
  cachedVehicleKinds.clear();
  sharedVehicleGlassMat = null;
  sharedVehicleChromeMat = null;
  sharedVehicleTireMat = null;
  sharedVehicleCaliperMat = null;
  sharedVehicleHeadLightMat = null;
  sharedVehicleTailLightMat = null;
  sharedVehicleWellMat = null;
  sharedCabinInteriorMat = null;
  sharedDriverSkinMat = null;
  sharedDriverHairMat = null;
  sharedDriverCivTorsoMat = null;
  sharedDriverCopTorsoMat = null;
  sharedDriverPlayerTorsoMat = null;
  sharedWheelGeos = null;
  sharedArchMats = null;
}


