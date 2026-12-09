// A standing figure built in code: tapered limbs and torso from lathe profiles, a hoodie, trousers,
// sneakers, a shaped head with a ponytail. Height about 1.66 m, weight resting on one leg.
import * as THREE from 'three';

const V = (r, y) => new THREE.Vector2(Math.max(r, 1e-4), y);

export function buildFigure(envMap){
  const env = m => { m.envMap = envMap; m.envMapIntensity = .45; return m; };
  const skin  = env(new THREE.MeshPhysicalMaterial({ color: 0xb27c60, roughness: .48, sheen: .5, sheenColor: 0xff9a7a, sheenRoughness: .55 }));
  const top   = env(new THREE.MeshPhysicalMaterial({ color: 0x22252c, roughness: .88, sheen: .6, sheenColor: 0x5d6372, sheenRoughness: .8 }));
  const pants = env(new THREE.MeshPhysicalMaterial({ color: 0x15171c, roughness: .8, sheen: .5, sheenColor: 0x4a4f5c, sheenRoughness: .75 }));
  const shoe  = env(new THREE.MeshStandardMaterial({ color: 0xe8e8ea, roughness: .55 }));
  const sole  = env(new THREE.MeshStandardMaterial({ color: 0xbfc1c6, roughness: .85 }));
  const hair  = env(new THREE.MeshPhysicalMaterial({ color: 0x1c1410, roughness: .42, sheen: 1, sheenColor: 0x7a5440, sheenRoughness: .4, clearcoat: .25, clearcoatRoughness: .5 }));
  const dark  = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: .3 });

  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const lathe = (pts, mat, segs = 36) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => V(r, y)), segs), mat);
  const ball = (mat, sx, sy, sz, segs = 32) => { const m = mesh(new THREE.SphereGeometry(1, segs, Math.round(segs * .75)), mat); m.scale.set(sx, sy, sz); return m; };
  const put = (parent, obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); parent.add(obj); return obj; };
  const G = () => new THREE.Group();

  const fig = G();

  // ---------- hips and legs ----------
  const hips = put(fig, G(), 0, .9, 0, 0, 0, .035);
  put(hips, lathe([[0,-.1],[.12,-.1],[.16,-.05],[.172,.01],[.162,.07],[.145,.12],[0,.12]], pants)).scale.set(1, 1, .74);
  const legs = [-1, 1].map(s => {
    const straight = s === 1;                                  // weight on the right leg
    const leg = put(hips, G(), s * .088, -.02, 0, straight ? 0 : -.06, 0, s * .018 - .035);
    put(leg, lathe([[0,-.42],[.056,-.42],[.06,-.37],[.072,-.22],[.084,-.08],[.088,0],[0,.03]], pants));
    const knee = put(leg, G(), 0, -.42, 0, straight ? 0 : .12);
    put(knee, ball(pants, .056, .05, .058, 20));
    put(knee, lathe([[0,-.39],[.034,-.39],[.04,-.32],[.054,-.17],[.057,-.1],[.054,0],[0,.02]], pants));
    const ankle = put(knee, G(), 0, -.39, 0, straight ? 0 : -.06);
    put(ankle, ball(shoe, .052, .046, .125, 24), 0, -.03, .05);           // sneaker upper
    put(ankle, ball(shoe, .045, .04, .05, 20), 0, -.01, -.03);             // heel collar
    const so = put(ankle, mesh(new THREE.CapsuleGeometry(.05, .17, 6, 16), sole), 0, -.07, .05, Math.PI / 2);
    so.scale.set(1.05, 1, .32);
    return leg;
  });

  // ---------- torso in a hoodie ----------
  const chest = put(hips, G(), 0, .1, 0, 0, 0, -.06);
  put(chest, lathe([[0,-.13],[.15,-.13],[.156,-.06],[.138,.02],[.14,.1],[.156,.19],[.17,.27],[.176,.33],[.162,.38],[.115,.415],[.06,.435],[0,.44]], top, 40)).scale.set(1.06, 1, .68);
  put(chest, ball(top, .17, .035, .12, 28), 0, -.12, .0);                                     // hem band
  const hood = put(chest, mesh(new THREE.TorusGeometry(.085, .034, 14, 40), top), 0, .415, -.012, Math.PI / 2);
  hood.scale.set(1.05, .95, 1);
  [-1, 1].forEach(s => put(chest, mesh(new THREE.CylinderGeometry(.004, .004, .13, 6), sole), s * .03, .33, .1, -.12));   // drawstrings
  put(chest, ball(top, .1, .05, .03, 20), 0, .08, .1);                                         // front pocket

  const shoulders = put(chest, G(), 0, .34, 0);
  const arms = [-1, 1].map(s => {
    const arm = put(shoulders, G(), s * .18, .015, 0, .04, 0, s * .13);
    put(arm, ball(top, .062, .056, .06, 24), 0, -.01, 0);                                      // shoulder
    put(arm, lathe([[0,-.29],[.038,-.29],[.042,-.24],[.049,-.1],[.054,-.03],[.05,0],[0,.03]], top));
    const elbow = put(arm, G(), 0, -.29, 0, -.22, 0, -s * .07);
    put(elbow, ball(top, .04, .036, .04, 16));
    put(elbow, lathe([[0,-.24],[.031,-.24],[.034,-.2],[.042,-.09],[.041,0],[0,.02]], top));
    put(elbow, mesh(new THREE.TorusGeometry(.031, .009, 8, 24), top), 0, -.232, 0, Math.PI / 2);   // cuff
    const hand = put(elbow, G(), 0, -.245, 0, .1, 0, s * .05);
    put(hand, ball(skin, .021, .052, .04, 20), 0, -.045, .004);                                  // palm
    put(hand, ball(skin, .018, .04, .034, 16), 0, -.1, .012).rotation.x = .25;                  // fingers, gently curled
    put(hand, mesh(new THREE.CapsuleGeometry(.0105, .032, 4, 10), skin), -s * .006, -.045, .038, .55);  // thumb
    return { arm, elbow, s };
  });

  // ---------- neck and head ----------
  put(chest, lathe([[0,0],[.048,0],[.044,.05],[.047,.1],[0,.11]], skin, 24), 0, .4, 0);
  const head = put(chest, G(), 0, .5, .005, 0, 0, .05);
  put(head, ball(skin, .074, .094, .094), 0, .115, -.006);                                      // cranium
  put(head, ball(skin, .062, .072, .07), 0, .062, .026);                                        // face and jaw
  put(head, ball(skin, .03, .022, .026, 16), 0, .022, .05);                                     // chin
  put(head, mesh(new THREE.ConeGeometry(.013, .034, 12), skin), 0, .088, .097, Math.PI / 2 + .35);   // nose
  [-1, 1].forEach(s => {
    put(head, ball(skin, .011, .024, .016, 12), s * .073, .095, -.002);                         // ears
    put(head, ball(dark, .008, .006, .005, 10), s * .026, .113, .086);                          // eyes
    put(head, ball(hair, .016, .0035, .006, 10), s * .026, .128, .088, 0, 0, -s * .12);         // brows
  });
  const cap = put(head, mesh(new THREE.SphereGeometry(1, 40, 30, 0, Math.PI * 2, 0, Math.PI * .6), hair), 0, .122, -.016, -.42);
  cap.scale.set(.08, .1, .1);
  [-1, 1].forEach(s => put(head, ball(hair, .02, .06, .05, 16), s * .066, .1, -.03, .2, 0, s * .1));   // hair over the ears
  const tail = put(head, G(), 0, .14, -.095, .42);
  put(tail, mesh(new THREE.TorusGeometry(.017, .006, 8, 20), dark), 0, 0, 0, Math.PI / 2);         // hair tie
  put(tail, lathe([[0,-.27],[.01,-.26],[.026,-.2],[.036,-.12],[.032,-.05],[.021,0],[0,.012]], hair, 24));

  // looks toward the far rings, side-on to the camera at the end of the scroll
  fig.rotation.y = -1.02;

  function update(t, glance){
    const b = Math.sin(t * 1.3);
    chest.scale.set(1 + b * .008, 1 + b * .006, 1 + b * .016);
    shoulders.position.y = .34 + b * .004;
    arms.forEach(({ arm, s }) => { arm.rotation.z = s * (.13 + b * .006); });
    hips.rotation.z = .035 + Math.sin(t * .35) * .006;                                           // slow weight shift
    head.rotation.set(glance.pitch, glance.yaw, .05);
    tail.rotation.x = .42 - glance.pitch * .6 + b * .01;
    tail.rotation.z = -glance.yaw * .25;
  }
  return { group: fig, head, update };
}
