/**
 * @jest-environment jsdom
 */
import { deliverJsonFile } from '../jsonFile.web';

describe('deliverJsonFile (web)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    URL.createObjectURL = jest.fn(() => 'blob:swipee/1');
    URL.revokeObjectURL = jest.fn();
  });
  afterEach(() => jest.useRealTimers());

  it('downloads the JSON under its name, then frees the blob', async () => {
    const clicked: { href: string; download: string; attached: boolean }[] = [];
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ href: this.href, download: this.download, attached: document.body.contains(this) });
    });

    await deliverJsonFile('swipee-data-2026-11-29.json', '{"a":1}');

    const blob = (URL.createObjectURL as jest.Mock).mock.calls[0][0] as Blob;
    expect(blob.type).toBe('application/json');
    expect(blob.size).toBe('{"a":1}'.length);
    expect(clicked).toEqual([{ href: 'blob:swipee/1', download: 'swipee-data-2026-11-29.json', attached: true }]);
    expect(document.querySelector('a')).toBeNull();

    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    jest.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:swipee/1');
  });
});
