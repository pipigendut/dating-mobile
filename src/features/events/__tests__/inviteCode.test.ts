import { codeInput } from '../inviteCode';

describe('codeInput', () => {
  it('capitalizes and adds the dash after four', () => {
    expect(codeInput('jz4k')).toBe('JZ4K');
    expect(codeInput('jz4k8')).toBe('JZ4K-8');
    expect(codeInput('jz4k82qm')).toBe('JZ4K-82QM');
  });

  it('takes a pasted code with spaces, a dash or extra text', () => {
    expect(codeInput(' JZ4K-82QM ')).toBe('JZ4K-82QM');
    expect(codeInput('jz4k 82qm')).toBe('JZ4K-82QM');
    expect(codeInput('JZ4K82QMXYZ')).toBe('JZ4K-82QM');
  });

  it('drops characters a code never has', () => {
    expect(codeInput('J0Z1-4IKL8')).toBe('JZ4K-8');
  });
});
