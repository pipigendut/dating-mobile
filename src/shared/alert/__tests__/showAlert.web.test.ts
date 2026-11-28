import { showAlert, useAlertQueue } from '../showAlert.web';

const queue = () => useAlertQueue.getState().queue;

describe('showAlert on the web', () => {
  beforeEach(() => useAlertQueue.setState({ queue: [] }));

  it('shows an OK button when none is given, and cannot be dismissed', () => {
    showAlert('Saved');
    expect(queue()).toHaveLength(1);
    expect(queue()[0]).toMatchObject({ title: 'Saved', buttons: [{ text: 'OK' }], cancelable: false });
  });

  it('can be dismissed when it has a cancel button', () => {
    showAlert('Block Rina?', 'They will not see you.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive' },
    ]);
    expect(queue()[0].cancelable).toBe(true);
  });

  it('follows options.cancelable and shows alerts one after another', () => {
    showAlert('First', undefined, [{ text: 'Cancel', style: 'cancel' }], { cancelable: false });
    showAlert('Second');
    expect(queue().map((a) => [a.title, a.cancelable])).toEqual([
      ['First', false],
      ['Second', false],
    ]);
    useAlertQueue.getState().shift();
    expect(queue().map((a) => a.title)).toEqual(['Second']);
  });
});
