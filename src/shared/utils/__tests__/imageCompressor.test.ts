import * as ImageManipulator from 'expo-image-manipulator';
import { localFileInfo } from '../../../services/localFile';
import { compressImage, fitWithin, nextTry } from '../imageCompressor';

jest.mock('expo-image-manipulator', () => ({ manipulateAsync: jest.fn(), SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('../../../services/localFile', () => ({ localFileInfo: jest.fn() }));

const manipulate = ImageManipulator.manipulateAsync as jest.Mock;
const info = localFileInfo as jest.Mock;
const MB = 1024 * 1024;

describe('fitWithin', () => {
  it('brings the longest side down, never up', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ resize: { width: 1600 } });
    expect(fitWithin(1080, 9000, 1600)).toEqual({ resize: { height: 1600 } });
    expect(fitWithin(600, 400, 1600)).toBeNull();
    expect(fitWithin(1600, 1600, 1600)).toBeNull();
  });
});

describe('nextTry', () => {
  it('lowers the quality to 0.5, then the size', () => {
    expect(nextTry(0.8, 1600)).toEqual({ quality: 0.7, maxEdge: 1600 });
    expect(nextTry(0.6, 1600)).toEqual({ quality: 0.5, maxEdge: 1600 });
    expect(nextTry(0.5, 1600)).toEqual({ quality: 0.5, maxEdge: 1280 });
  });
});

describe('compressImage', () => {
  beforeEach(() => {
    manipulate.mockReset();
    info.mockReset();
  });

  it('stops at the first result under the target, and says its size', async () => {
    manipulate.mockResolvedValue({ uri: 'small.jpg', width: 1600, height: 1200 });
    info.mockResolvedValue({ size: 0.3 * MB });
    const out = await compressImage('big.heic', { width: 4000, height: 3000 });
    expect(out).toEqual({ uri: 'small.jpg', width: 1600, height: 1200, size: 0.3 * MB });
    expect(manipulate).toHaveBeenCalledTimes(1);
    expect(manipulate).toHaveBeenCalledWith('big.heic', [{ resize: { width: 1600 } }], { compress: 0.8, format: 'jpeg' });
  });

  it('tries again from the original with lower quality until it fits', async () => {
    manipulate.mockResolvedValue({ uri: 'x.jpg', width: 1600, height: 1200 });
    info.mockResolvedValueOnce({ size: 2 * MB }).mockResolvedValueOnce({ size: 0.4 * MB });
    await compressImage('big.jpg', { width: 4000, height: 3000 });
    expect(manipulate).toHaveBeenCalledTimes(2);
    expect(manipulate.mock.calls[1]).toEqual(['big.jpg', [{ resize: { width: 1600 } }], { compress: 0.7, format: 'jpeg' }]);
  });

  it('reads the size when the picker did not give it, and accepts any original size', async () => {
    manipulate.mockResolvedValueOnce({ uri: 'big.png', width: 800, height: 600 }).mockResolvedValue({ uri: 'x.jpg', width: 800, height: 600 });
    info.mockResolvedValue({ size: 0.2 * MB });
    const out = await compressImage('big.png');
    expect(out.width).toBe(800);
    expect(manipulate.mock.calls[1]).toEqual(['big.png', [], { compress: 0.8, format: 'jpeg' }]);
  });

  it('refuses what stays too big', async () => {
    manipulate.mockResolvedValue({ uri: 'x.jpg', width: 1600, height: 1200 });
    info.mockResolvedValue({ size: 6 * MB });
    await expect(compressImage('huge.jpg', { width: 4000, height: 3000 })).rejects.toThrow(/small enough/);
  });
});
