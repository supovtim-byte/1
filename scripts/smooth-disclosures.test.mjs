import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const script = fs.readFileSync(new URL('../dist/smooth-disclosures.js', import.meta.url), 'utf8');
function setup(reduced = false) {
  const animations = [];
  const panels = [0, 1].map(() => {
    const summary = { getBoundingClientRect: () => ({ height: 40 }), addEventListener(type, fn) { this.click = fn; } };
    return { open: false, summary, querySelector: () => summary, getAttribute: () => 'prices', removeAttribute() {},
      getBoundingClientRect() { return { height: this.open ? 160 : 40 }; },
      animate(frames) { const animation = { frames, cancel() {} }; animations.push(animation); return animation; },
    };
  });
  vm.runInNewContext(script, {
    Element: { prototype: { animate() {} } }, matchMedia: () => ({ matches: reduced }),
    document: { querySelectorAll: () => panels },
  });
  const click = panel => panel.summary.click({ target: { closest: () => null }, preventDefault() {} });
  return { panels, animations, click };
}
test('opening a peer animates the previous panel closed before restoring native height', () => {
  const { panels, animations, click } = setup();
  click(panels[0]); animations[0].onfinish();
  click(panels[1]);
  assert.ok(panels[0].open && panels[1].open, 'previous content remains visible during closing');
  assert.equal(animations[1].frames[1].height, '40px');
  animations[1].onfinish(); animations[2].onfinish();
  assert.equal(panels[0].open, false); assert.equal(panels[1].open, true);
});
test('an interrupted close cannot close a reopened panel', () => {
  const { panels, animations, click } = setup();
  click(panels[0]); click(panels[0]); click(panels[0]);
  animations[1].onfinish(); animations[2].onfinish();
  assert.equal(panels[0].open, true);
});
test('reduced motion switches panels immediately without animations', () => {
  const { panels, animations, click } = setup(true);
  click(panels[0]); click(panels[1]);
  assert.equal(panels[0].open, false); assert.equal(panels[1].open, true);
  assert.equal(animations.length, 0);
});
