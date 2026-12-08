import { distanceMeters } from './geo';

describe('distanceMeters', () => {
  it('is zero for the same point and ~111 m per 0.001° of latitude', () => {
    expect(distanceMeters(40.2, 29.21, 40.2, 29.21)).toBe(0);
    expect(distanceMeters(40.2, 29.21, 40.201, 29.21)).toBeCloseTo(111.2, 0);
  });

  it('shrinks longitude degrees with latitude', () => {
    expect(distanceMeters(40.2, 29.21, 40.2, 29.211)).toBeCloseTo(85, 0);
  });
});
