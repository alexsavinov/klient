import { Play, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import type { NewMedia } from '@/data';
import { formatTime } from '@/shared/lib';
import { isVideo } from './video';
import './media.css';

type Item = NewMedia['media'];

const Thumb = ({ item }: { item: Item }) => (
  <>
    {item.thumb ? (
      <img src={item.thumb} alt={`${isVideo(item) ? 'Видео' : 'Фото'} от ${formatTime(item.created)}`} />
    ) : (
      <span className="no-thumb">Видео</span>
    )}
    {isVideo(item) && (
      <span className="play">
        <Play size={18} fill="currentColor" />
      </span>
    )}
  </>
);

interface MediaGridProps {
  items: Item[];
  /** В одну строку с прокруткой вбок. */
  strip?: boolean;
  /** Если задано, вместо перехода к просмотру у каждого элемента есть кнопка «Убрать». */
  onRemove?: (id: string) => void;
}

export function MediaGrid({ items, strip, onRemove }: MediaGridProps) {
  const { pathname } = useLocation();
  return (
    <div className={strip ? 'media strip' : 'media'}>
      {items.map(item =>
        onRemove ? (
          <div key={item.id} className="thumb">
            <Thumb item={item} />
            <button type="button" className="remove" aria-label="Убрать" onClick={() => onRemove(item.id)}>
              <X size={16} />
            </button>
          </div>
        ) : (
          <Link key={item.id} className="thumb" to={`/media/${item.id}`} state={{ from: pathname }}>
            <Thumb item={item} />
          </Link>
        ),
      )}
    </div>
  );
}
