import { mockEvent } from '~/mocks/datas/registers';
import { EventType } from '~/models/register';
import { remarkOperation } from './remark';

const remark = (comment: string) =>
  mockEvent(101, {
    id: 42,
    type_id: EventType.REMARK,
    start_date: '2026-10-13T08:30:00',
    end_date: '2026-10-13T11:45:00',
    comment,
  });

describe('remarkOperation', () => {
  it('creates the observation when the student has none', () => {
    expect(remarkOperation(undefined, 'Fièvre')).toStrictEqual({
      kind: 'create',
      comment: 'Fièvre',
    });
  });

  it('does nothing without observation nor text', () => {
    expect(remarkOperation(undefined, '   ')).toStrictEqual({ kind: 'none' });
  });

  it('replaces the text of the existing observation', () => {
    expect(remarkOperation(remark('Toux'), 'Fièvre')).toStrictEqual({
      kind: 'update',
      remarkId: 42,
      comment: 'Fièvre',
    });
  });

  it('deletes the existing observation when the text is emptied', () => {
    expect(remarkOperation(remark('Toux'), ' ')).toStrictEqual({
      kind: 'delete',
      remarkId: 42,
    });
  });

  it('does nothing when the text is the same, once trimmed', () => {
    expect(remarkOperation(remark('Fièvre'), '  Fièvre ')).toStrictEqual({
      kind: 'none',
    });
  });

  it('records the text trimmed', () => {
    expect(remarkOperation(undefined, '  Fièvre  ')).toStrictEqual({
      kind: 'create',
      comment: 'Fièvre',
    });
  });
});
