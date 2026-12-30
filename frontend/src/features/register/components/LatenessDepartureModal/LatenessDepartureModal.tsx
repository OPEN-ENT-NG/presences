import { ModalBeta } from '@edifice.io/react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useRestoreFocus } from '~/hooks/useRestoreFocus';

interface LatenessDepartureModalProps {
  onClose: () => void;
}

/**
 * Lateness and departure of a student, open as long as it is rendered. Empty
 * for now: its sections come with their own user stories.
 */
export const LatenessDepartureModal = ({
  onClose,
}: LatenessDepartureModalProps) => {
  const { t } = useTranslation('presences');
  useRestoreFocus(true);

  // Rendered from a student row: the portal takes the dialog out of the list
  return createPortal(
    <ModalBeta
      id="presences-lateness-departure-modal"
      data-testid="presences-modal-lateness-departure"
      size="m"
      isOpen
      onModalClose={onClose}
    >
      <ModalBeta.Header onModalClose={onClose}>
        {t('presences.register.lateness.departure.add')}
      </ModalBeta.Header>
    </ModalBeta>,
    document.body,
  );
};
