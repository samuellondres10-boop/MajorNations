import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEMANS_CENTERLINE,
  LEMANS_CORNERS,
  computeTrackRibbon,
  getCornerById,
  getCornerCameraPose,
  getNextCornerId,
  getOverviewCameraPose,
  getPrevCornerId,
} from './lemansTrack';

test('Le Mans centerline preserves exact reference layout proportions and closes cleanly', () => {
  assert.equal(LEMANS_CENTERLINE.length, 200);

  const xs = LEMANS_CENTERLINE.map((p) => p[0]);
  const zs = LEMANS_CENTERLINE.map((p) => p[1]);
  const width = Math.max(...xs) - Math.min(...xs);
  const depth = Math.max(...zs) - Math.min(...zs);
  const aspect = width / depth;

  assert.ok(Math.abs(width - 20) < 0.05, `Expected track width ~20, got ${width}`);
  assert.ok(aspect > 1.72 && aspect < 1.82, `Expected reference aspect ~1.77, got ${aspect}`);

  const first = LEMANS_CENTERLINE[0];
  const last = LEMANS_CENTERLINE[LEMANS_CENTERLINE.length - 1];
  const closingGap = Math.hypot(first[0] - last[0], first[1] - last[1]);
  assert.ok(closingGap < 0.35, `Expected seamless closed loop, gap was ${closingGap}`);
});

test('all 12 Le Mans corners map cleanly onto unique centerline positions', () => {
  assert.equal(LEMANS_CORNERS.length, 12);
  const ids = new Set(LEMANS_CORNERS.map((c) => c.id));
  assert.equal(ids.size, LEMANS_CORNERS.length);

  for (const corner of LEMANS_CORNERS) {
    assert.ok(corner.name.length > 3);
    assert.ok(
      corner.centerlineIndex >= 0 && corner.centerlineIndex < LEMANS_CENTERLINE.length
    );
    const point = LEMANS_CENTERLINE[corner.centerlineIndex];
    assert.deepEqual(corner.position, point);
  }
});

test('corner navigation cycles forward and backward cleanly', () => {
  assert.equal(getNextCornerId(null), 'largada');
  assert.equal(getNextCornerId('largada'), 'dunlop');
  assert.equal(getNextCornerId('ford'), 'largada');

  assert.equal(getPrevCornerId(null), 'ford');
  assert.equal(getPrevCornerId('largada'), 'ford');
  assert.equal(getPrevCornerId('dunlop'), 'largada');

  const mulsanne = getCornerById('mulsanne');
  assert.ok(mulsanne);
  const focusPose = getCornerCameraPose(mulsanne);
  assert.ok(focusPose.position[1] > 3.5);
  assert.equal(focusPose.target[0], mulsanne.position[0]);
  assert.ok(Math.abs(focusPose.target[2] - (mulsanne.position[1] + 0.65)) < 1e-6);

  const desktopOverview = getOverviewCameraPose(1.45);
  const mobileOverview = getOverviewCameraPose(0.8);
  assert.ok(desktopOverview.position[1] > 16);
  assert.ok(mobileOverview.position[1] > desktopOverview.position[1]);
});

test('computeTrackRibbon builds valid non-degenerate 3D geometry buffers', () => {
  const ribbon = computeTrackRibbon(LEMANS_CENTERLINE, 0.36, 0.24, 0.02, true);
  assert.equal(ribbon.leftEdge.length, LEMANS_CENTERLINE.length);
  assert.equal(ribbon.rightEdge.length, LEMANS_CENTERLINE.length);
  assert.ok(ribbon.positions.length > 0);
  assert.ok(ribbon.indices.length > 0);

  for (let i = 0; i < ribbon.positions.length; i++) {
    assert.ok(Number.isFinite(ribbon.positions[i]), `Non-finite vertex at ${i}`);
  }
  for (let i = 0; i < ribbon.normals.length; i++) {
    assert.ok(Number.isFinite(ribbon.normals[i]), `Non-finite normal at ${i}`);
  }
});
