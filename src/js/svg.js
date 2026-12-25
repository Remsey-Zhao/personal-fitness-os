(function (root) {
  'use strict';

  function ptsStr(pts) { return pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }
  function figure(g, pose) {
    var s = '<g transform="translate(' + g[0] + ',' + g[1] + ')">';
    if (pose.props) s += pose.props;
    if (pose.bones) {
      pose.bones.forEach(function (b) {
        var pts = b.pts || b;
        var cls = b.cls || '';
        s += '<polyline class="' + cls + '" points="' + ptsStr(pts) + '"/>';
      });
    }
    if (pose.head) s += '<circle class="head" cx="' + pose.head[0] + '" cy="' + pose.head[1] + '" r="' + (pose.head[2] || 8) + '"/>';
    return s + '</g>';
  }
  function arrow(x1, y1, x2, y2, curve) {
    var d = curve ? 'M' + x1 + ' ' + y1 + ' Q' + ((x1 + x2) / 2) + ' ' + (Math.min(y1, y2) - 14) + ' ' + x2 + ' ' + y2 : 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2;
    return '<path class="motion-arrow" d="' + d + '" marker-end="url(#exArrow)"/>';
  }
  var DEFS = '<defs><marker id="exArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--purple)"/></marker></defs>';

  function panel(x, label, pose, extra) {
    return '<g transform="translate(' + x + ',0)">' +
      '<rect x="6" y="4" width="148" height="126" rx="10" fill="var(--panel3)" opacity=".55"/>' +
      '<line class="gnd" x1="14" y1="128" x2="146" y2="128"/>' +
      figure([0, 0], pose) +
      (extra || '') +
      '<text class="fig-lbl" x="14" y="144">' + label + '</text>' +
      '</g>';
  }

  var POSES = {
    horizontal_push: [
      { head: [118, 92], bones: [{ pts: [[110, 96], [70, 96]], cls: 'torso' }, { pts: [[70, 96], [52, 112], [58, 126]] }, { pts: [[70, 96], [60, 114], [66, 126]] }, { pts: [[108, 96], [108, 64]], cls: 'limb' }], props: '<rect class="gear" x="42" y="100" width="96" height="5" rx="2"/><line class="gear" x1="88" y1="38" x2="132" y2="38"/><line class="gear" x1="92" y1="32" x2="92" y2="44"/><line class="gear" x1="128" y1="32" x2="128" y2="44"/>' },
      { head: [118, 92], bones: [{ pts: [[110, 96], [70, 96]], cls: 'torso' }, { pts: [[70, 96], [52, 112], [58, 126]] }, { pts: [[70, 96], [60, 114], [66, 126]] }, { pts: [[108, 96], [86, 72], [104, 60]], cls: 'limb' }], props: '<rect class="gear" x="42" y="100" width="96" height="5" rx="2"/><line class="gear" x1="88" y1="54" x2="132" y2="54"/><line class="gear" x1="92" y1="48" x2="92" y2="60"/><line class="gear" x1="128" y1="48" x2="128" y2="60"/>' }
    ],
    incline_push: [
      { head: [122, 84], bones: [{ pts: [[114, 92], [76, 104]], cls: 'torso' }, { pts: [[76, 104], [58, 118], [64, 126]] }, { pts: [[112, 88], [112, 58]], cls: 'limb' }], props: '<path class="gear" d="M42 118 L86 86 L100 90 L58 124 Z"/><line class="gear" x1="94" y1="34" x2="132" y2="38"/><line class="gear" x1="98" y1="28" x2="98" y2="40"/><line class="gear" x1="128" y1="32" x2="128" y2="44"/>' },
      { head: [122, 84], bones: [{ pts: [[114, 92], [76, 104]], cls: 'torso' }, { pts: [[76, 104], [58, 118], [64, 126]] }, { pts: [[112, 88], [94, 68], [110, 56]], cls: 'limb' }], props: '<path class="gear" d="M42 118 L86 86 L100 90 L58 124 Z"/><line class="gear" x1="94" y1="50" x2="132" y2="54"/><line class="gear" x1="98" y1="44" x2="98" y2="56"/><line class="gear" x1="128" y1="48" x2="128" y2="60"/>' }
    ],
    fly: [
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 88]], cls: 'torso' }, { pts: [[85, 88], [70, 108], [68, 126]] }, { pts: [[85, 88], [100, 108], [102, 126]] }, { pts: [[85, 52], [56, 52], [44, 58]], cls: 'limb' }, { pts: [[85, 52], [114, 52], [126, 58]], cls: 'limb' }] },
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 88]], cls: 'torso' }, { pts: [[85, 88], [70, 108], [68, 126]] }, { pts: [[85, 88], [100, 108], [102, 126]] }, { pts: [[85, 52], [74, 66], [88, 70]], cls: 'limb' }, { pts: [[85, 52], [96, 66], [88, 70]], cls: 'limb' }] }
    ],
    vertical_push: [
      { head: [85, 38], bones: [{ pts: [[85, 48], [85, 92]], cls: 'torso' }, { pts: [[85, 92], [70, 110], [68, 126]] }, { pts: [[85, 92], [100, 110], [102, 126]] }, { pts: [[85, 56], [62, 54], [58, 36]], cls: 'limb' }, { pts: [[85, 56], [108, 54], [112, 36]], cls: 'limb' }], props: '<line class="gear" x1="48" y1="34" x2="122" y2="34"/>' },
      { head: [85, 38], bones: [{ pts: [[85, 48], [85, 92]], cls: 'torso' }, { pts: [[85, 92], [70, 110], [68, 126]] }, { pts: [[85, 92], [100, 110], [102, 126]] }, { pts: [[85, 56], [68, 34], [68, 14]], cls: 'limb' }, { pts: [[85, 56], [102, 34], [102, 14]], cls: 'limb' }], props: '<line class="gear" x1="58" y1="12" x2="112" y2="12"/>' }
    ],
    lateral_raise: [
      { head: [85, 36], bones: [{ pts: [[85, 46], [85, 90]], cls: 'torso' }, { pts: [[85, 90], [72, 108], [70, 126]] }, { pts: [[85, 90], [98, 108], [100, 126]] }, { pts: [[85, 54], [68, 84], [64, 98]], cls: 'limb' }, { pts: [[85, 54], [102, 84], [106, 98]], cls: 'limb' }] },
      { head: [85, 36], bones: [{ pts: [[85, 46], [85, 90]], cls: 'torso' }, { pts: [[85, 90], [72, 108], [70, 126]] }, { pts: [[85, 90], [98, 108], [100, 126]] }, { pts: [[85, 54], [56, 52], [40, 50]], cls: 'limb' }, { pts: [[85, 54], [114, 52], [130, 50]], cls: 'limb' }] }
    ],
    vertical_pull: [
      { head: [88, 46], bones: [{ pts: [[88, 56], [88, 94]], cls: 'torso' }, { pts: [[88, 94], [68, 104], [66, 126]] }, { pts: [[88, 94], [108, 104], [110, 126]] }, { pts: [[88, 62], [68, 30], [62, 18]], cls: 'limb' }, { pts: [[88, 62], [108, 30], [114, 18]], cls: 'limb' }], props: '<line class="gear" x1="48" y1="16" x2="128" y2="16"/><line class="gnd" x1="46" y1="114" x2="132" y2="114"/>' },
      { head: [88, 46], bones: [{ pts: [[88, 56], [88, 94]], cls: 'torso' }, { pts: [[88, 94], [68, 104], [66, 126]] }, { pts: [[88, 94], [108, 104], [110, 126]] }, { pts: [[88, 62], [64, 62], [66, 76]], cls: 'limb' }, { pts: [[88, 62], [112, 62], [110, 76]], cls: 'limb' }], props: '<line class="gear" x1="54" y1="56" x2="122" y2="56"/><line class="gnd" x1="46" y1="114" x2="132" y2="114"/>' }
    ],
    horizontal_row: [
      { head: [112, 58], bones: [{ pts: [[104, 64], [64, 88]], cls: 'torso' }, { pts: [[64, 88], [56, 108], [56, 126]] }, { pts: [[64, 88], [72, 108], [74, 126]] }, { pts: [[96, 70], [70, 78], [52, 78]], cls: 'limb' }], props: '<line class="gear" x1="44" y1="78" x2="30" y2="78"/><line class="gear" x1="30" y1="60" x2="30" y2="110"/>' },
      { head: [112, 58], bones: [{ pts: [[104, 64], [64, 88]], cls: 'torso' }, { pts: [[64, 88], [56, 108], [56, 126]] }, { pts: [[64, 88], [72, 108], [74, 126]] }, { pts: [[98, 70], [74, 82], [60, 92]], cls: 'limb' }], props: '<line class="gear" x1="52" y1="94" x2="34" y2="94"/><line class="gear" x1="30" y1="60" x2="30" y2="110"/>' }
    ],
    pull_over: [
      { head: [85, 36], bones: [{ pts: [[85, 46], [85, 92]], cls: 'torso' }, { pts: [[85, 92], [70, 110], [68, 126]] }, { pts: [[85, 92], [100, 110], [102, 126]] }, { pts: [[85, 56], [70, 30], [68, 12]], cls: 'limb' }, { pts: [[85, 56], [100, 30], [102, 12]], cls: 'limb' }], props: '<line class="gear" x1="58" y1="10" x2="112" y2="10"/><line class="gear" x1="85" y1="2" x2="85" y2="10"/>' },
      { head: [85, 36], bones: [{ pts: [[85, 46], [82, 92]], cls: 'torso' }, { pts: [[82, 92], [68, 110], [66, 126]] }, { pts: [[82, 92], [98, 110], [100, 126]] }, { pts: [[85, 56], [74, 88], [74, 106]], cls: 'limb' }, { pts: [[85, 56], [96, 88], [96, 106]], cls: 'limb' }], props: '<line class="gear" x1="64" y1="108" x2="106" y2="108"/>' }
    ],
    curl: [
      { head: [85, 36], bones: [{ pts: [[85, 46], [85, 92]], cls: 'torso' }, { pts: [[85, 92], [72, 110], [70, 126]] }, { pts: [[85, 92], [98, 110], [100, 126]] }, { pts: [[85, 54], [82, 86], [78, 104]], cls: 'limb' }], props: '<circle class="gear" cx="76" cy="110" r="6"/>' },
      { head: [85, 36], bones: [{ pts: [[85, 46], [85, 92]], cls: 'torso' }, { pts: [[85, 92], [72, 110], [70, 126]] }, { pts: [[85, 92], [98, 110], [100, 126]] }, { pts: [[85, 54], [84, 82], [112, 66]], cls: 'limb' }], props: '<circle class="gear" cx="118" cy="62" r="6"/>' }
    ],
    triceps_ext: [
      { head: [85, 40], bones: [{ pts: [[85, 50], [85, 94]], cls: 'torso' }, { pts: [[85, 94], [72, 112], [70, 126]] }, { pts: [[85, 94], [98, 112], [100, 126]] }, { pts: [[90, 56], [104, 68], [92, 84]], cls: 'limb' }], props: '<line class="gear" x1="138" y1="20" x2="138" y2="106"/><line class="gear" x1="128" y1="20" x2="138" y2="20"/>' },
      { head: [85, 40], bones: [{ pts: [[85, 50], [85, 94]], cls: 'torso' }, { pts: [[85, 94], [72, 112], [70, 126]] }, { pts: [[85, 94], [98, 112], [100, 126]] }, { pts: [[90, 56], [103, 70], [102, 94]], cls: 'limb' }], props: '<line class="gear" x1="138" y1="20" x2="138" y2="106"/><line class="gear" x1="128" y1="20" x2="138" y2="20"/><line class="gear" x1="102" y1="98" x2="138" y2="98"/>' }
    ],
    squat: [
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 88]], cls: 'torso' }, { pts: [[85, 88], [72, 108], [70, 126]] }, { pts: [[85, 88], [98, 108], [100, 126]] }, { pts: [[85, 52], [70, 72], [66, 90]], cls: 'limb' }, { pts: [[85, 52], [100, 72], [104, 90]], cls: 'limb' }], props: '<line class="gear" x1="56" y1="94" x2="114" y2="94"/><line class="gear" x1="60" y1="88" x2="60" y2="100"/><line class="gear" x1="110" y1="88" x2="110" y2="100"/>' },
      { head: [85, 62], bones: [{ pts: [[85, 72], [82, 108]], cls: 'torso' }, { pts: [[82, 108], [56, 108], [56, 126]] }, { pts: [[82, 108], [108, 108], [108, 126]] }, { pts: [[85, 78], [64, 74], [50, 70]], cls: 'limb' }, { pts: [[85, 78], [106, 74], [120, 70]], cls: 'limb' }], props: '<line class="gear" x1="42" y1="70" x2="128" y2="70"/>' }
    ],
    lunge: [
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 88]], cls: 'torso' }, { pts: [[85, 88], [72, 108], [70, 126]] }, { pts: [[85, 88], [98, 108], [100, 126]] }, { pts: [[85, 54], [70, 86], [68, 102]], cls: 'limb' }, { pts: [[85, 54], [100, 86], [102, 102]], cls: 'limb' }] },
      { head: [85, 42], bones: [{ pts: [[85, 52], [85, 96]], cls: 'torso' }, { pts: [[85, 96], [112, 104], [112, 126]] }, { pts: [[85, 96], [60, 116], [44, 124]] }, { pts: [[85, 60], [68, 88], [68, 104]], cls: 'limb' }, { pts: [[85, 60], [102, 88], [102, 104]], cls: 'limb' }] }
    ],
    hinge: [
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 90]], cls: 'torso' }, { pts: [[85, 90], [72, 108], [70, 126]] }, { pts: [[85, 90], [98, 108], [100, 126]] }, { pts: [[85, 54], [84, 86], [82, 106]], cls: 'limb' }], props: '<line class="gear" x1="62" y1="106" x2="104" y2="106"/>' },
      { head: [114, 56], bones: [{ pts: [[106, 62], [66, 88]], cls: 'torso' }, { pts: [[66, 88], [62, 108], [60, 126]] }, { pts: [[66, 88], [74, 108], [76, 126]] }, { pts: [[98, 68], [84, 92], [80, 108]], cls: 'limb' }], props: '<line class="gear" x1="52" y1="104" x2="96" y2="104"/>' }
    ],
    hip_thrust: [
      { head: [116, 86], bones: [{ pts: [[108, 90], [74, 98]], cls: 'torso' }, { pts: [[74, 98], [56, 110], [56, 126]] }, { pts: [[74, 98], [72, 112], [74, 126]] }], props: '<rect class="gear" x="104" y="94" width="22" height="5" rx="2"/><line class="gear" x1="112" y1="64" x2="112" y2="94"/>' },
      { head: [116, 86], bones: [{ pts: [[108, 90], [74, 84]], cls: 'torso' }, { pts: [[74, 84], [58, 104], [56, 126]] }, { pts: [[74, 84], [70, 108], [74, 126]] }], props: '<rect class="gear" x="104" y="94" width="22" height="5" rx="2"/><line class="gear" x1="112" y1="64" x2="112" y2="94"/><line class="gear" x1="70" y1="76" x2="84" y2="72"/>' }
    ],
    leg_press: [
      { head: [116, 68], bones: [{ pts: [[108, 74], [86, 92]], cls: 'torso' }, { pts: [[86, 92], [106, 102], [118, 96]] }, { pts: [[86, 92], [108, 110], [120, 104]] }], props: '<line class="gear" x1="36" y1="100" x2="56" y2="60"/><line class="gear" x1="28" y1="108" x2="50" y2="70"/><line class="gnd" x1="96" y1="94" x2="136" y2="112"/>' },
      { head: [116, 68], bones: [{ pts: [[108, 74], [86, 92]], cls: 'torso' }, { pts: [[86, 92], [104, 74], [128, 58]] }, { pts: [[86, 92], [106, 80], [130, 64]] }], props: '<line class="gear" x1="36" y1="100" x2="56" y2="60"/><line class="gear" x1="28" y1="108" x2="50" y2="70"/><line class="gnd" x1="96" y1="94" x2="136" y2="112"/>' }
    ],
    leg_ext: [
      { head: [72, 44], bones: [{ pts: [[72, 54], [74, 88]], cls: 'torso' }, { pts: [[74, 88], [100, 88], [104, 108], [106, 120]], cls: 'limb' }], props: '<rect class="gear" x="52" y="88" width="28" height="5" rx="2"/><line class="gear" x1="110" y1="120" x2="110" y2="126"/><line class="gnd" x1="44" y1="94" x2="76" y2="94"/>' },
      { head: [72, 44], bones: [{ pts: [[72, 54], [74, 88]], cls: 'torso' }, { pts: [[74, 88], [104, 88], [136, 84]], cls: 'limb' }], props: '<rect class="gear" x="52" y="88" width="28" height="5" rx="2"/><line class="gnd" x1="44" y1="94" x2="76" y2="94"/>' }
    ],
    leg_curl: [
      { head: [46, 88], bones: [{ pts: [[54, 90], [104, 94]], cls: 'torso' }, { pts: [[104, 94], [128, 102], [132, 122]] }], props: '<rect class="gear" x="44" y="96" width="66" height="5" rx="2"/>' },
      { head: [46, 88], bones: [{ pts: [[54, 90], [104, 94]], cls: 'torso' }, { pts: [[104, 94], [128, 96], [114, 74]], cls: 'limb' }], props: '<rect class="gear" x="44" y="96" width="66" height="5" rx="2"/>' }
    ],
    calf: [
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 90]], cls: 'torso' }, { pts: [[85, 90], [78, 108], [76, 126]] }, { pts: [[85, 90], [92, 108], [94, 126]] }, { pts: [[85, 54], [70, 82], [68, 96]], cls: 'limb' }, { pts: [[85, 54], [100, 82], [102, 96]], cls: 'limb' }], props: '<rect class="gear" x="64" y="124" width="44" height="5" rx="2"/>' },
      { head: [85, 28], bones: [{ pts: [[85, 38], [85, 86]], cls: 'torso' }, { pts: [[85, 86], [78, 104], [78, 118]] }, { pts: [[85, 86], [92, 104], [92, 118]] }, { pts: [[85, 48], [70, 76], [68, 90]], cls: 'limb' }, { pts: [[85, 48], [100, 76], [102, 90]], cls: 'limb' }], props: '<rect class="gear" x="64" y="124" width="44" height="5" rx="2"/><line class="gear" x1="78" y1="118" x2="74" y2="126"/><line class="gear" x1="92" y1="118" x2="96" y2="126"/>' }
    ],
    plank: [
      { head: [122, 92], bones: [{ pts: [[114, 96], [66, 104]], cls: 'torso' }, { pts: [[66, 104], [36, 122], [22, 126]], cls: 'limb' }, { pts: [[66, 104], [40, 120], [26, 126]] }, { pts: [[108, 98], [104, 118], [90, 122]], cls: 'limb' }] },
      { head: [122, 94], bones: [{ pts: [[114, 98], [66, 106]], cls: 'torso' }, { pts: [[66, 106], [36, 122], [22, 126]], cls: 'limb' }, { pts: [[66, 106], [40, 120], [26, 126]] }, { pts: [[108, 100], [104, 118], [90, 122]], cls: 'limb' }] }
    ],
    crunch: [
      { head: [42, 96], bones: [{ pts: [[52, 100], [96, 104]], cls: 'torso' }, { pts: [[96, 104], [112, 84], [118, 124]] }, { pts: [[100, 104], [114, 86], [120, 124]] }] },
      { head: [64, 68], bones: [{ pts: [[72, 76], [98, 100]], cls: 'torso' }, { pts: [[98, 100], [112, 84], [118, 124]] }, { pts: [[100, 100], [114, 86], [120, 124]] }] }
    ],
    leg_raise: [
      { head: [85, 30], bones: [{ pts: [[85, 40], [85, 84]], cls: 'torso' }, { pts: [[85, 84], [82, 104], [82, 124]] }, { pts: [[85, 84], [90, 104], [90, 124]] }, { pts: [[85, 40], [68, 30], [60, 20]], cls: 'limb' }, { pts: [[85, 40], [102, 30], [110, 20]], cls: 'limb' }], props: '<line class="gear" x1="48" y1="16" x2="122" y2="16"/>' },
      { head: [85, 30], bones: [{ pts: [[85, 40], [85, 84]], cls: 'torso' }, { pts: [[85, 84], [120, 78], [140, 74]], cls: 'limb' }, { pts: [[85, 84], [118, 82], [140, 80]] }, { pts: [[85, 40], [68, 30], [60, 20]], cls: 'limb' }, { pts: [[85, 40], [102, 30], [110, 20]], cls: 'limb' }], props: '<line class="gear" x1="48" y1="16" x2="122" y2="16"/>' }
    ],
    twist: [
      { head: [85, 42], bones: [{ pts: [[85, 52], [85, 96]], cls: 'torso' }, { pts: [[85, 96], [116, 102], [118, 122]] }, { pts: [[85, 96], [114, 106], [116, 126]] }, { pts: [[85, 60], [64, 76], [46, 70]], cls: 'limb' }, { pts: [[85, 60], [96, 78], [112, 80]], cls: 'limb' }] },
      { head: [85, 42], bones: [{ pts: [[85, 52], [85, 96]], cls: 'torso' }, { pts: [[85, 96], [116, 102], [118, 122]] }, { pts: [[85, 96], [114, 106], [116, 126]] }, { pts: [[85, 60], [106, 78], [122, 82]], cls: 'limb' }, { pts: [[85, 60], [66, 74], [50, 68]], cls: 'limb' }] }
    ],
    dead_bug: [
      { head: [40, 102], bones: [{ pts: [[50, 106], [96, 106]], cls: 'torso' }, { pts: [[96, 106], [110, 86], [98, 70]] }, { pts: [[96, 106], [112, 88], [100, 72]] }, { pts: [[56, 102], [60, 76], [62, 58]], cls: 'limb' }, { pts: [[62, 102], [66, 76], [68, 58]], cls: 'limb' }] },
      { head: [40, 102], bones: [{ pts: [[50, 106], [96, 106]], cls: 'torso' }, { pts: [[96, 106], [126, 114], [140, 120]], cls: 'limb' }, { pts: [[96, 106], [112, 88], [100, 72]] }, { pts: [[58, 102], [36, 80], [22, 66]], cls: 'limb' }, { pts: [[62, 102], [66, 76], [68, 58]] }] }
    ],
    dip: [
      { head: [85, 34], bones: [{ pts: [[85, 44], [85, 86]], cls: 'torso' }, { pts: [[85, 86], [74, 112], [60, 120]] }, { pts: [[85, 86], [98, 112], [112, 120]] }, { pts: [[85, 52], [64, 56], [62, 80]], cls: 'limb' }, { pts: [[85, 52], [106, 56], [108, 80]], cls: 'limb' }], props: '<line class="gear" x1="56" y1="80" x2="94" y2="80"/><line class="gear" x1="118" y1="80" x2="126" y2="80"/>' },
      { head: [85, 52], bones: [{ pts: [[85, 62], [85, 100]], cls: 'torso' }, { pts: [[85, 100], [74, 118], [62, 124]] }, { pts: [[85, 100], [98, 118], [110, 124]] }, { pts: [[85, 68], [64, 66], [62, 80]], cls: 'limb' }, { pts: [[85, 68], [106, 66], [108, 80]], cls: 'limb' }], props: '<line class="gear" x1="56" y1="80" x2="94" y2="80"/><line class="gear" x1="118" y1="80" x2="126" y2="80"/>' }
    ],
    cardio: [
      { head: [72, 44], bones: [{ pts: [[72, 54], [74, 88]], cls: 'torso' }, { pts: [[74, 88], [60, 106], [62, 124]] }, { pts: [[74, 88], [90, 104], [86, 122]] }, { pts: [[72, 62], [96, 74], [102, 84]], cls: 'limb' }], props: '<path class="gear" d="M30 122 L140 104 L144 112 L34 130 Z"/><line class="gear" x1="130" y1="102" x2="130" y2="72"/><line class="gear" x1="130" y1="72" x2="112" y2="72"/>' },
      { head: [72, 40], bones: [{ pts: [[72, 50], [76, 84]], cls: 'torso' }, { pts: [[76, 84], [92, 100], [86, 120]] }, { pts: [[76, 84], [62, 104], [62, 124]] }, { pts: [[72, 58], [94, 66], [102, 80]], cls: 'limb' }], props: '<path class="gear" d="M30 122 L140 104 L144 112 L34 130 Z"/><line class="gear" x1="130" y1="102" x2="130" y2="72"/><line class="gear" x1="130" y1="72" x2="112" y2="72"/>' }
    ]
  };

  function exerciseSVG(pattern, opts) {
    opts = opts || {};
    var pair = POSES[pattern] || POSES.horizontal_push;
    var height = opts.compact ? 154 : 160;
    var arrowS = arrow(170, 62, 190, 62, false);
    return '<svg viewBox="0 0 340 152" class="ex-schematic" role="img" aria-label="动作分步示意图" preserveAspectRatio="xMidYMid meet">' +
      DEFS + panel(0, '起始', pair[0]) + panel(184, opts.endLabel || '完成', pair[1]) + arrow(166, 60, 184, 60, false) +
      '</svg>';
  }

  /* ---------- machine icons ---------- */
  var MACHINE_ICONS = {
    cable_crossover: '<path class="machine-svg" d="M40 18v90M160 18v90M28 108h34M138 108h34M40 28h16v14H40M144 28h16v14h-16"/><path class="machine-svg accent-part" d="M56 34h18v44H56M126 34h18v44h-18M74 56h52"/><circle class="machine-svg purple-part" cx="100" cy="56" r="4"/><path class="machine-svg thin" d="M48 100h104"/>',
    smith: '<path class="machine-svg" d="M46 16v92M154 16v92M46 108h108"/><path class="machine-svg accent-part" d="M36 42h128M42 42l6-8M42 42l6 8M158 42l-6-8M158 42l-6 8"/><path class="machine-svg purple-part" d="M80 10v98M120 10v98"/><circle class="machine-svg thin" cx="100" cy="72" r="9"/>',
    lat_pulldown: '<path class="machine-svg" d="M50 104V20h100v84M60 104h80"/><path class="machine-svg accent-part" d="M66 28h68M60 50h80"/><path class="machine-svg purple-part" d="M100 28v34M84 62h32"/><circle class="machine-svg thin" cx="84" cy="86" r="7"/><path class="machine-svg thin" d="M66 100h68"/>',
    seated_row: '<path class="machine-svg" d="M44 104V20h50v84"/><path class="machine-svg accent-part" d="M48 48h42v44H48M112 84h44"/><circle class="machine-svg purple-part" cx="120" cy="84" r="6"/><path class="machine-svg thin" d="M86 110h70"/>',
    pec_deck: '<path class="machine-svg" d="M100 22v84M78 106h44"/><path class="machine-svg accent-part" d="M100 44L62 34M100 44l38-10M100 62L66 56M100 62l34-6"/><circle class="machine-svg purple-part" cx="100" cy="72" r="5"/><path class="machine-svg thin" d="M84 108h32"/>',
    leg_press: '<path class="machine-svg" d="M34 60l44-40M42 68l44-40M56 20l24 8M112 80h50v20h-50z"/><path class="machine-svg accent-part" d="M104 88l30-22M104 98l30-22"/><circle class="machine-svg purple-part" cx="88" cy="90" r="5"/>',
    leg_ext: '<path class="machine-svg" d="M50 100V46h28v54M40 104h50v-8"/><path class="machine-svg accent-part" d="M78 62h34l22 12M112 74l8 22"/><circle class="machine-svg purple-part" cx="120" cy="98" r="5"/><path class="machine-svg thin" d="M96 104h54"/>',
    leg_curl: '<path class="machine-svg" d="M40 72h68v22H40zM108 72l28 8"/><path class="machine-svg accent-part" d="M136 80l-14 22"/><circle class="machine-svg purple-part" cx="120" cy="104" r="5"/><path class="machine-svg thin" d="M40 104h66"/>',
    treadmill: '<path class="machine-svg" d="M32 94h100l20 10H40z"/><path class="machine-svg accent-part" d="M134 94l-8-52M126 42h-22"/><path class="machine-svg purple-part" d="M78 70l-2-22 10 12"/><path class="machine-svg thin" d="M48 88h64"/>',
    elliptical: '<path class="machine-svg" d="M46 106h72l18-14"/><ellipse class="machine-svg accent-part" cx="100" cy="84" rx="26" ry="10"/><path class="machine-svg purple-part" d="M128 74l10-44M138 30l-24 6M56 92l24-10"/><circle class="machine-svg thin" cx="76" cy="102" r="6"/>',
    squat_rack: '<path class="machine-svg" d="M48 14v96M152 14v96M48 110h104M48 24h104"/><path class="machine-svg accent-part" d="M58 42h20v8H58M122 42h20v8h-20M64 84h72"/><path class="machine-svg purple-part" d="M56 100h88" class="thin"/><path class="machine-svg thin" d="M84 84v-6M116 84v-6"/>',
    bench_rack: '<path class="machine-svg" d="M56 20v88M144 20v88M56 42h20M124 42h20M70 104h100"/><path class="machine-svg accent-part" d="M48 36h104M56 104h64v-10"/><path class="machine-svg purple-part" d="M64 104v8M136 104v8"/>'
  };
  function machineSVG(kind) {
    var inner = MACHINE_ICONS[kind] || MACHINE_ICONS.cable_crossover;
    return '<svg viewBox="0 0 200 120" role="img" aria-label="器械外观示意图" preserveAspectRatio="xMidYMid meet">' + inner + '</svg>';
  }

  /* ---------- chapter visuals ---------- */
  function courseVisual(kind, ch) {
    var head = '<svg viewBox="0 0 560 190" role="img" aria-label="课程示意图" preserveAspectRatio="xMidYMid meet">';
    var style = '<style>.cv-t{font:600 12px sans-serif;fill:var(--ink2)}.cv-s{font:10px sans-serif;fill:var(--muted)}.cv-a{font:10px sans-serif;fill:var(--accent)}.cv-p{font:10px sans-serif;fill:var(--purple)}.cv-l{stroke:var(--line2);stroke-width:1;fill:none}.cv-acc{stroke:var(--accent);stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round}.cv-pur{stroke:var(--purple);stroke-width:2;fill:none;stroke-linecap:round}.cv-bar{fill:var(--accent);opacity:.75}.cv-bar2{fill:var(--purple);opacity:.65}.cv-soft{fill:var(--accent);opacity:.12}.cv-softp{fill:var(--purple);opacity:.13}</style>';
    var body = '';
    if (kind === 'anatomy') {
      body = '<rect x="20" y="18" width="520" height="154" rx="12" class="cv-soft"/>' +
        '<path class="cv-acc" d="M80 130 L160 130 L206 78"/><circle cx="80" cy="130" r="7" class="cv-bar"/><circle cx="206" cy="78" r="7" class="cv-bar2"/>' +
        '<path class="cv-pur" d="M100 116 Q150 60 190 66"/><path class="cv-l" d="M100 116 L104 128M100 116 Q148 62 186 66"/>' +
        '<text x="58" y="152" class="cv-s">关节（支点）</text><text x="188" y="64" class="cv-s">骨（杠杆）</text><text x="118" y="78" class="cv-p">肌腹 → 肌腱（拉力）</text>' +
        '<rect x="300" y="36" width="220" height="118" rx="10" class="cv-softp"/>' +
        '<text x="316" y="60" class="cv-t">主动肌 · 协同肌 · 稳定肌</text>' +
        '<text x="316" y="82" class="cv-s">主动肌：产生主要动作（如胸大肌）</text><text x="316" y="102" class="cv-s">协同肌：协助方向与发力（如三角肌前束）</text><text x="316" y="122" class="cv-s">稳定肌：固定关节与核心（如腹直肌）</text><text x="316" y="142" class="cv-p">拮抗肌：需要放松以让动作顺畅</text>';
    } else if (kind === 'mps') {
      body = '<text x="44" y="26" class="cv-t">训练后肌肉蛋白质合成（MPS）的示意变化</text>' +
        '<path class="cv-l" d="M50 40 V156 H530"/><path class="cv-acc" d="M60 120 C120 120 140 66 220 58 C300 52 360 86 440 104 C480 112 505 116 525 118"/><path class="cv-soft" d="M60 120 C120 120 140 66 220 58 C300 52 360 86 440 104 C480 112 505 116 525 118 L525 156 L60 156 Z"/>' +
        '<line x1="120" y1="34" x2="120" y2="156" stroke="var(--purple)" stroke-dasharray="4 4"/><text x="124" y="48" class="cv-p">力量训练</text>' +
        '<text x="160" y="44" class="cv-s">蛋白质合成升高（约 24h+，因训练量与个体而异）</text><text x="380" y="136" class="cv-s">恢复期：蛋白质 + 热量 + 睡眠</text><text x="60" y="170" class="cv-s">训练</text><text x="500" y="170" class="cv-s">时间</text>';
    } else if (kind === 'motor_unit') {
      body = '<text x="40" y="28" class="cv-t">运动单位：一个神经元 + 一组肌纤维</text>' +
        '<circle cx="80" cy="92" r="20" class="cv-softp" stroke="var(--purple)" stroke-width="2"/><text x="62" y="96" class="cv-p">运动神经元</text>' +
        '<path class="cv-pur" d="M100 86 C150 70 160 50 200 50 M100 94 C160 94 170 96 200 96 M100 102 C150 118 160 132 200 132"/>' +
        '<path class="cv-acc" d="M200 50 H440" opacity=".35"/><path class="cv-acc" d="M200 96 H480"/><path class="cv-acc" d="M200 132 H360" opacity=".65"/>' +
        '<text x="452" y="46" class="cv-s">小 / 慢运动单位（耐力）</text><text x="490" y="92" class="cv-s">大（被招募）</text><text x="372" y="128" class="cv-s">轻负荷</text>' +
        '<text x="40" y="170" class="cv-s">训练早期：先学会“叫更多人、更同步地发力”——这就是力量先涨得快的原因之一。</text>';
    } else if (kind === 'tension') {
      body = '<text x="40" y="28" class="cv-t">机械张力：肌肉在张力下被激活</text>' +
        '<rect x="60" y="60" width="140" height="70" rx="10" class="cv-soft"/><text x="88" y="90" class="cv-a">负荷 / 张力</text><text x="86" y="108" class="cv-s">重量 × 控制 × 幅度</text>' +
        '<path class="cv-pur" d="M220 96 H310"/><path class="cv-pur" d="M300 86 L314 96 L300 106"/>' +
        '<rect x="336" y="48" width="190" height="94" rx="10" class="cv-softp"/><text x="352" y="72" class="cv-t">细胞信号（如 mTORC1）</text><text x="352" y="94" class="cv-s">核糖体翻译 ↑</text><text x="352" y="114" class="cv-s">肌肉蛋白质合成（MPS）↑</text>';
    } else if (kind === 'atp') {
      body = '<text x="40" y="26" class="cv-t">三种供能系统同时工作，比例随强度与时间变化</text>' +
        '<rect x="50" y="48" width="450" height="100" rx="10" class="cv-soft"/>' +
        '<path class="cv-acc" d="M70 132 C110 60 140 54 200 110 C270 150 360 138 480 124"/><text x="70" y="44" class="cv-a">磷酸原（数秒）</text>' +
        '<path class="cv-pur" d="M70 132 C130 80 190 68 280 84 C360 98 420 116 480 126"/><text x="190" y="44" class="cv-p">糖酵解（数十秒–数分钟）</text>' +
        '<path class="cv-l" d="M70 132 C180 110 300 100 480 98"/><text x="376" y="92" class="cv-s">氧化磷酸化（持久）</text>' +
        '<text x="70" y="172" class="cv-s">强度高、时间短 →</text><text x="430" y="172" class="cv-s">← 强度低、时间长</text>';
    } else if (kind === 'macros') {
      body = '<text x="40" y="26" class="cv-t">三大营养素的分工</text>' +
        '<rect x="44" y="46" width="150" height="104" rx="10" class="cv-soft"/><text x="60" y="70" class="cv-a">蛋白质 4 kcal/g</text><text x="60" y="92" class="cv-s">肌肉、酶、免疫物质</text><text x="60" y="112" class="cv-s">约 1.4–2.0 g/kg/天</text><text x="60" y="132" class="cv-s">蛋 / 奶 / 豆 / 禽肉</text>' +
        '<rect x="206" y="46" width="150" height="104" rx="10" class="cv-softp"/><text x="222" y="70" class="cv-p">碳水 4 kcal/g</text><text x="222" y="92" class="cv-s">糖原 = 训练燃料</text><text x="222" y="112" class="cv-s">约 3–6 g/kg/天</text><text x="222" y="132" class="cv-s">米 / 面 / 薯 / 杂粮</text>' +
        '<rect x="368" y="46" width="150" height="104" rx="10" class="cv-soft"/><text x="384" y="70" class="cv-a">脂肪 9 kcal/g</text><text x="384" y="92" class="cv-s">激素、细胞膜、吸收</text><text x="384" y="112" class="cv-s">约 0.6–1.2 g/kg/天</text><text x="384" y="132" class="cv-s">烹调油 / 坚果 / 鱼</text>' +
        '<text x="40" y="172" class="cv-s">先满足全天蛋白质与总热量，再谈训练前后的时间点。</text>';
    } else if (kind === 'energy_balance') {
      body = '<text x="40" y="26" class="cv-t">体重趋势看长期能量平衡</text>' +
        '<rect x="50" y="52" width="170" height="94" rx="10" class="cv-soft"/><text x="66" y="78" class="cv-a">摄入</text><text x="66" y="100" class="cv-s">食物与饮料</text><text x="66" y="122" class="cv-s">蛋白质 · 碳水 · 脂肪</text>' +
        '<text x="248" y="105" class="cv-t">≈</text>' +
        '<rect x="290" y="52" width="220" height="94" rx="10" class="cv-softp"/><text x="306" y="78" class="cv-p">消耗（TDEE）</text><text x="306" y="98" class="cv-s">BMR + 食物热效应</text><text x="306" y="116" class="cv-s">+ NEAT + 运动消耗</text><text x="306" y="134" class="cv-s">公式估算 ±10–15%</text>' +
        '<text x="40" y="172" class="cv-s">每日体重会因水分、糖原、盐分和食物残渣波动 1–2 kg；看 2–4 周均值。</text>';
    } else if (kind === 'volume') {
      var hs = [28, 34, 40, 46, 50, 56, 60, 62, 68, 72, 76, 60];
      var bars = hs.map(function (h, i) { return '<rect class="cv-bar" x="' + (54 + i * 37) + '" y="' + (150 - h) + '" width="22" height="' + h + '" rx="3"/>'; }).join('');
      body = '<text x="40" y="24" class="cv-t">12 周容量示意：逐步增加 → 第 12 周减量复盘</text>' + bars +
        '<path class="cv-l" d="M46 150 H510"/><text x="54" y="168" class="cv-s">W1</text><text x="240" y="168" class="cv-s">W6</text><text x="428" y="168" class="cv-s">W12 减量</text>' +
        '<path class="cv-pur" d="M56 108 C150 84 240 64 360 52"/><text x="290" y="44" class="cv-p">渐进超负荷（次数 / 重量 / 组数）</text>';
    } else if (kind === 'recovery') {
      body = '<text x="40" y="26" class="cv-t">恢复：训练是刺激，增长发生在恢复期</text>' +
        '<rect x="50" y="52" width="200" height="96" rx="10" class="cv-soft"/><text x="66" y="78" class="cv-a">睡眠 7–9 小时</text><text x="66" y="100" class="cv-s">修复 · 记忆 · 食欲调节</text><text x="66" y="122" class="cv-s">长期不足 → 表现与恢复下降</text>' +
        '<rect x="270" y="52" width="240" height="96" rx="10" class="cv-softp"/><text x="286" y="78" class="cv-p">DOMS（延迟性酸痛）示意</text><path class="cv-pur" d="M290 128 C320 116 340 88 378 84 C416 80 440 106 500 126"/><text x="286" y="144" class="cv-s">训练后 24–72 小时达峰，随后缓解</text>' +
        '<text x="40" y="172" class="cv-s">尖锐关节痛、麻木、胸痛/眩晕不是正常酸痛，应停止并求助。</text>';
    } else {
      var cx = 280, cy = 100, r = 58;
      var nodes = [[cx, cy - r, '目标'], [cx + r, cy, '计划'], [cx, cy + r, '执行'], [cx - r, cy, '复盘']];
      body = '<circle cx="280" cy="100" r="58" class="cv-l" stroke-dasharray="4 5"/>' +
        nodes.map(function (n, i) { return '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="26" class="' + (i % 2 ? 'cv-softp' : 'cv-soft') + '" stroke="' + (i % 2 ? 'var(--purple)' : 'var(--accent)') + '" stroke-width="1.5"/><text x="' + (n[0] - 14) + '" y="' + (n[1] + 4) + '" class="cv-t">' + n[2] + '</text>'; }).join('') +
        '<text x="350" y="58" class="cv-s">四问：目标？每周几次？</text><text x="350" y="76" class="cv-s">在哪练？能坚持多久？</text>' +
        '<text x="350" y="108" class="cv-p">每次只改一个变量</text><text x="350" y="128" class="cv-s">每 4 周复盘一次</text>' +
        '<text x="356" y="148" class="cv-s">8–12 周为一个周期</text><text x="40" y="176" class="cv-s">训练计划是可检验的假设，不是圣经。</text>';
    }
    return head + style + body + '</svg>';
  }

  /* ---------- charts ---------- */
  function lineChart(points, opts) {
    opts = opts || {};
    var W = opts.width || 520, H = opts.height || 170, pad = { l: 38, r: 12, t: 12, b: 24 };
    if (!points || !points.length) return '<div class="chart-empty">暂无数据，记录后将在这里显示趋势。</div>';
    var ys = points.map(function (p) { return p.y; });
    var min = Math.min.apply(null, ys), max = Math.max.apply(null, ys);
    if (max === min) { max += 1; min -= 1; }
    var padV = (max - min) * 0.12; min -= padV; max += padV;
    var iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    function X(i) { return pad.l + (points.length === 1 ? iw / 2 : i * iw / (points.length - 1)); }
    function Y(v) { return pad.t + (max - v) / (max - min) * ih; }
    var grid = '', ticks = 4;
    for (var g = 0; g <= ticks; g++) {
      var v = min + (max - min) * g / ticks;
      var y = Y(v);
      grid += '<line class="chart-grid" x1="' + pad.l + '" y1="' + y + '" x2="' + (W - pad.r) + '" y2="' + y + '"/>';
      grid += '<text class="chart-axis" x="' + (pad.l - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + (Math.abs(v) >= 100 ? Math.round(v) : v.toFixed(1)) + '</text>';
    }
    var line = points.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ');
    var area = line + ' L' + X(points.length - 1).toFixed(1) + ' ' + (H - pad.b) + ' L' + X(0).toFixed(1) + ' ' + (H - pad.b) + ' Z';
    var dots = points.map(function (p, i) { return '<circle class="chart-dot" cx="' + X(i).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.2"><title>' + (p.x || '') + '：' + p.y + (opts.unit || '') + '</title></circle>'; }).join('');
    var labels = '';
    var step = Math.max(1, Math.ceil(points.length / 6));
    points.forEach(function (p, i) {
      if (i % step === 0 || i === points.length - 1) labels += '<text class="chart-axis" x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + String(p.x || '').slice(0, 10) + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (opts.label || '趋势图') + '">' + grid + '<path class="chart-area" d="' + area + '"/><path class="chart-line ' + (opts.color || '') + '" d="' + line + '"/>' + dots + labels + '</svg>';
  }

  function barChart(points, opts) {
    opts = opts || {};
    var W = opts.width || 520, H = opts.height || 170, pad = { l: 36, r: 10, t: 12, b: 26 };
    if (!points || !points.length) return '<div class="chart-empty">暂无数据，完成训练后将在这里显示容量。</div>';
    var max = Math.max.apply(null, points.map(function (p) { return p.y; })) || 1;
    var iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    var bw = Math.max(6, Math.min(28, iw / points.length * 0.62));
    var bars = points.map(function (p, i) {
      var x = pad.l + (i + 0.5) * iw / points.length - bw / 2;
      var h = Math.max(2, p.y / max * ih);
      return '<rect class="chart-bar" x="' + x.toFixed(1) + '" y="' + (pad.t + ih - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + (p.x || '') + '：' + p.y + (opts.unit || '') + '</title></rect>';
    }).join('');
    var labels = '';
    var step = Math.max(1, Math.ceil(points.length / 7));
    points.forEach(function (p, i) {
      if (i % step === 0 || i === points.length - 1) {
        var x = pad.l + (i + 0.5) * iw / points.length;
        labels += '<text class="chart-axis" x="' + x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + String(p.x || '').slice(0, 10) + '</text>';
      }
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (opts.label || '柱状图') + '"><line class="chart-grid" x1="' + pad.l + '" y1="' + (H - pad.b) + '" x2="' + (W - pad.r) + '" y2="' + (H - pad.b) + '"/><text class="chart-axis" x="' + (pad.l - 5) + '" y="' + (pad.t + 8) + '" text-anchor="end">' + Math.round(max) + '</text>' + bars + labels + '</svg>';
  }

  function donut(percent, label) {
    var p = Math.max(0, Math.min(100, percent || 0));
    var c = 2 * Math.PI * 40;
    return '<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="' + (label || '进度') + ' ' + Math.round(p) + '%"><circle class="ring-bg" cx="50" cy="50" r="40"/><circle class="ring-fg" cx="50" cy="50" r="40" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - p / 100)).toFixed(1) + '"/></svg>';
  }

  root.PFO = root.PFO || {};
  root.PFO.svg = { exercise: exerciseSVG, machine: machineSVG, courseVisual: courseVisual, lineChart: lineChart, barChart: barChart, donut: donut, POSES: POSES };
})(window);
