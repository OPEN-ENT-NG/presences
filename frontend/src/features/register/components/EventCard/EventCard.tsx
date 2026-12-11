import clsx from 'clsx';
import './EventCard.css';
import { ReactNode, useId } from 'react';

export type EventCardVariant = 'absence' | 'lateness' | 'departure';

interface EventCardProps {
  variant: EventCardVariant;
  icon: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}

export const EventCard = ({
  variant,
  icon,
  title,
  action,
  children,
}: EventCardProps) => {
  const titleId = useId();

  return (
    <section
      className={clsx('event-card', `event-card--${variant}`)}
      aria-labelledby={titleId}
    >
      <div className="event-card__header">
        <span className="event-card__icon" aria-hidden="true">
          {icon}
        </span>
        <h3 id={titleId} className="event-card__title">
          {title}
        </h3>
        {action}
      </div>
      {children && <div className="event-card__body">{children}</div>}
    </section>
  );
};
