import { Dropdown, IconButton, IconButtonProps } from '@edifice.io/react';
import { IconClockAlert, IconOptions } from '@edifice.io/react/icons';
import { RefAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { RegisterStudent } from '~/models/register';
import { latenessOf } from '../../utils/lateness';
import './StudentActionsMenu.css';

interface StudentActionsMenuProps {
  student: RegisterStudent;
  onLatenessClick: () => void;
}

/** The actions of a student row, also available for an absent student. */
export const StudentActionsMenu = ({
  student,
  onLatenessClick,
}: StudentActionsMenuProps) => {
  const { t } = useTranslation('presences');

  return (
    <Dropdown placement="bottom-end" noWrap>
      {(
        triggerProps: Omit<IconButtonProps, 'ref'> &
          RefAttributes<HTMLButtonElement>,
      ) => (
        <>
          <IconButton
            {...triggerProps}
            type="button"
            className="student-actions-menu__trigger"
            variant="ghost"
            color="tertiary"
            size="sm"
            icon={<IconOptions />}
            aria-label={t('presences.register.student.actions', {
              name: student.name,
            })}
            data-testid={`presences-button-actions-${student.id}`}
          />
          <Dropdown.Menu role="menu">
            <Dropdown.Item
              icon={<IconClockAlert />}
              onClick={onLatenessClick}
              data-testid={`presences-button-lateness-${student.id}`}
            >
              {t(
                latenessOf(student)
                  ? 'presences.register.lateness.edit'
                  : 'presences.register.lateness.add',
              )}
            </Dropdown.Item>
          </Dropdown.Menu>
        </>
      )}
    </Dropdown>
  );
};
