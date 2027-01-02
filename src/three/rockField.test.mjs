import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, IcosahedronGeometry } from 'three';
import { RockField } from './rockField.ts';

test('Rock collisions follow sloping stone, including submerged bases', () => {
  const field = new RockField();
  const boulder = new IcosahedronGeometry(1, 5).scale(1.2, 1.55, 0.7).translate(10, -0.26, -16);
  field.add(boulder);
  assert.ok(field.height(10, -16) > 1.25);
  const slope = field.height(10.95, -16);
  assert.ok(slope > 0.25 && slope < 1);
  assert.equal(field.height(10, -15), 0);
  assert.equal(field.height(8, -17), 0);
});

test('Overlapping surfaces retain the uppermost ledge and leave adjacent gaps clear', () => {
  const field = new RockField();
  field.add(new BoxGeometry(1, 1.5, 2).translate(9, 0.25, -16));
  field.add(new BoxGeometry(2, 0.4, 2).translate(9, 0, -16));
  assert.equal(field.height(9, -16), 1);
  assert.ok(Math.abs(field.height(9.82, -16) - 0.2) < 0.01);
  assert.equal(field.height(10.3, -16), 0);
  assert.equal(field.height(0, -66), 0);
});
