import React, { useEffect, useRef } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronDown, Shuffle, GripVertical, MoreVertical } from 'lucide-react';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import { useAuth } from '../../contexts/AuthContext';
import GlassCard from '../../components/GlassCard/GlassCard';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SortableItem = ({ id, song, isPlaying, onClick, subsonic }) => {
  const { openOptions } = useSongOptions();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.9 : 1,
    zIndex: isDragging ? 999 : 1,
    position: 'relative',
    willChange: isDragging ? 'transform' : 'auto',
  };

  return (
    <div ref={setNodeRef} style={style} id={isPlaying ? 'active-queue-item' : undefined}>
      <GlassCard 
        className={`flex items-center space-x-4 p-3 border-none ${isPlaying ? 'ring-2 ring-white bg-white/20' : 'bg-white/10'} ${isDragging ? '!backdrop-blur-none shadow-[0_20px_50px_rgba(0,0,0,0.5)] bg-white/20 scale-[1.02]' : ''}`}
        onClick={onClick}
      >
        <div
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          data-no-ripple
          className="cursor-grab active:cursor-grabbing p-1 text-gray-400 shrink-0 touch-none"
        >
          <GripVertical size={20} />
        </div>
        <div className="flex-1 flex items-center space-x-4 overflow-hidden">
          <img 
            src={subsonic?.getCoverArtUrl(song.coverArt, 100)} 
            alt="" 
            className="w-12 h-12 rounded-lg object-cover"
          />
          <div className="flex-1 overflow-hidden">
            <h4 className={`font-semibold truncate ${isPlaying ? 'text-white' : 'text-white'}`}>{song.title}</h4>
            <p className="text-sm text-gray-300 truncate">{song.artist}</p>
          </div>
        </div>
        {isPlaying && (
          <div className="w-4 h-4 bg-white rounded-full animate-pulse mr-2 shadow-[0_0_10px_rgba(255,255,255,0.8)] shrink-0"></div>
        )}
        <button 
          onClick={(e) => { e.stopPropagation(); openOptions(song); }}
          className="p-2 ml-1 text-gray-400 rounded-full shrink-0 touch-none"
        >
          <MoreVertical size={20} />
        </button>
      </GlassCard>
    </div>
  );
};

const Queue = ({ isEmbedded = false }) => {
  const { queue, currentIndex, playSongFromQueue, isShuffled, toggleShuffle, currentSong, reorderQueue } = usePlayer();
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();

  const coverUrl = subsonic?.getCoverArtUrl(currentSong?.coverArt, 600);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const scrollRef = useRef(null);

  useEffect(() => {
    const activeItem = document.getElementById('active-queue-item');
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleDrag = (e) => {
    if (!scrollRef.current) return;
    
    if (e.cancelable && e.type !== 'touchmove' && e.type !== 'touchstart') {
      e.preventDefault();
    }
    
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = scrollRef.current.getBoundingClientRect();
    
    let percentage = (clientY - rect.top) / rect.height;
    percentage = Math.max(0, Math.min(1, percentage));
    
    const scrollContainer = isEmbedded ? scrollRef.current.parentElement : document.getElementById('queue-scroll-container');
    if (scrollContainer) {
      const maxScroll = scrollContainer.scrollHeight - scrollContainer.clientHeight;
      scrollContainer.scrollTo({
        top: percentage * maxScroll,
        behavior: 'auto'
      });
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = queue.findIndex(s => s.queueId === active.id);
      const newIndex = queue.findIndex(s => s.queueId === over.id);
      reorderQueue(oldIndex, newIndex);
    }
  };

  return (
    <div 
      id="queue-scroll-container"
      className={isEmbedded ? "flex flex-col h-full overflow-y-auto" : "fixed inset-0 z-50 flex flex-col bg-cover bg-center transition-all duration-500 overflow-y-auto"}
      style={isEmbedded ? {} : { backgroundImage: `url(${coverUrl})` }}
    >
      <div 
        ref={scrollRef}
        className="fixed top-24 bottom-24 right-0 w-8 z-40 touch-none group cursor-pointer"
        onTouchMove={handleDrag}
        onTouchStart={handleDrag}
        onMouseDown={handleDrag}
        onMouseMove={(e) => { if (e.buttons === 1) handleDrag(e); }}
        title="Drag up/down to fast scroll"
      >
        <div className="absolute right-1 top-0 bottom-0 w-1 bg-white/0 group-active:bg-white/50 rounded-full" />
      </div>

      {!isEmbedded && <div className="fixed inset-0 bg-black/70 backdrop-blur-3xl pointer-events-none"></div>}

      <div className={`relative z-10 flex flex-col min-h-full ${isEmbedded ? 'p-2' : 'p-6'} text-white`}>
        <div className={`flex items-center justify-between mb-8 sticky top-0 ${isEmbedded ? 'pt-2' : 'pt-6'} pb-4 z-20`}>
          {!isEmbedded ? (
            <button onClick={() => navigate(-1)} className="p-2 rounded-full">
              <ChevronDown size={28} />
            </button>
          ) : <div className="w-10"></div>}
          <h2 className={`${isEmbedded ? 'text-2xl' : 'text-xl'} font-bold drop-shadow-md`}>Up Next</h2>
          <button onClick={toggleShuffle} className={`p-2 transition-colors ${isShuffled ? 'text-blue-400' : 'text-white'}`}>
            <Shuffle size={24} />
          </button>
        </div>

        <div className="space-y-2 pb-24">
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext 
              items={queue.map(s => s.queueId)}
              strategy={verticalListSortingStrategy}
            >
              {queue.map((song, idx) => {
                const isPlaying = idx === currentIndex;
                return (
                  <SortableItem
                    key={song.queueId}
                    id={song.queueId}
                    song={song}
                    isPlaying={isPlaying}
                    onClick={() => playSongFromQueue(idx)}
                    subsonic={subsonic}
                  />
                );
              })}
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </div>
  );
};

export default Queue;
