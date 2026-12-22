import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Heart, ImagePlus, Send, X } from 'lucide-react';
import type { FeedPost, UserProfile } from '../types';
import {
  formatRelativeTime,
  IMAGE_FILE_ACCEPT,
  isUserVisiblyOnline,
  processImageFile,
} from '../utils/storage';
import { Avatar } from './Avatar';

interface FeedPageProps {
  posts: FeedPost[];
  usersById: Record<string, UserProfile>;
  activeUser: UserProfile;
  onCreatePost: (content: string, image?: string) => void;
  onToggleLike: (postId: string) => void;
  onViewProfile: (userId: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning') => void;
}

const CATEGORY_LABELS: Record<NonNullable<FeedPost['category']>, string> = {
  status: 'Status update',
  pet: 'Pets Arena',
  match: 'Mutual Match',
  gift: 'Virtual Gift',
  wink: 'Wink 😉',
  flirt: 'Luv-Flirt 💘',
  badge: 'Badge Unlocked 🏆',
  luv: 'Luv 💖',
};

export function FeedPage({
  posts,
  usersById,
  activeUser,
  onCreatePost,
  onToggleLike,
  onViewProfile,
  onNotify,
}: FeedPageProps) {
  const [content, setContent] = useState('');
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [filter, setFilter] = useState<'all' | 'status' | 'activity'>('all');

  const sortedPosts = [...posts]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((p) => {
      if (filter === 'status') return !p.category || p.category === 'status';
      if (filter === 'activity') return p.category && p.category !== 'status';
      return true;
    });

  async function handleImagePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, isGif } = await processImageFile(file, 400, 0.8);
      setImageData(dataUrl);
      if (isGif) {
        onNotify('Animated GIF attached — full motion preserved!', 'success');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Could not attach photo.',
        'warning'
      );
    }
    e.target.value = '';
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim() && !imageData) return;
    onCreatePost(content.trim(), imageData);
    setContent('');
    setImageData(undefined);
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
            Live Status Feed
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Share what you&apos;re up to and follow matches, gifts, and pet adoptions.
          </p>
        </div>

        <div className="flex items-center gap-1 self-start rounded-xl bg-white p-1 border border-slate-200/80 shadow-sm sm:self-auto">
          {(
            [
              ['all', 'All'],
              ['status', 'Updates'],
              ['activity', 'Activity'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex gap-3.5">
          <Avatar
            src={activeUser.avatar}
            name={activeUser.name}
            className="h-11 w-11 rounded-full"
            online={isUserVisiblyOnline(activeUser)}
          />
          <div className="flex-1 space-y-3">
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`What's going on in ${activeUser.city}, ${activeUser.name.split(' ')[0]}?`}
              className="w-full resize-none rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-200"
            />

            {imageData && (
              <div className="relative inline-block overflow-hidden rounded-xl border border-slate-200">
                <img
                  src={imageData}
                  alt="Post attachment"
                  className="max-h-48 rounded-xl object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageData(undefined)}
                  aria-label="Remove attached photo"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900">
                <ImagePlus className="h-4 w-4 text-[#2563eb]" />
                Add Photo / GIF
                <input
                  type="file"
                  accept={IMAGE_FILE_ACCEPT}
                  onChange={handleImagePick}
                  className="sr-only"
                />
              </label>
              <button
                type="submit"
                disabled={!content.trim() && !imageData}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                  content.trim() || imageData
                    ? 'bg-[#e11d48] text-white hover:bg-rose-700 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                Post Update
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Posts List */}
      <div className="space-y-4">
        {sortedPosts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
            No posts in this view yet. Share the first status update above!
          </div>
        ) : (
          sortedPosts.map((post) => {
            const author = usersById[post.authorId];
            if (!author) return null;
            const likedByMe = post.likes.includes(activeUser.id);
            const categoryLabel = post.category
              ? CATEGORY_LABELS[post.category]
              : 'Status update';

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm animate-card-in"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onViewProfile(author.id)}
                    className="shrink-0 cursor-pointer"
                  >
                    <Avatar
                      src={author.avatar}
                      name={author.name}
                      className="h-11 w-11 rounded-full"
                      online={isUserVisiblyOnline(author)}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <button
                        type="button"
                        onClick={() => onViewProfile(author.id)}
                        className="font-display text-base font-bold text-slate-900 hover:text-[#e11d48] cursor-pointer"
                      >
                        {author.name}
                      </button>
                      <span className="text-xs text-slate-500">
                        {author.city} · {formatRelativeTime(post.createdAt)} ·{' '}
                        <span
                          className={
                            post.category && post.category !== 'status'
                              ? 'font-semibold text-[#2563eb]'
                              : ''
                          }
                        >
                          {categoryLabel}
                        </span>
                      </span>
                    </div>

                    {post.content && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                        {post.content}
                      </p>
                    )}

                    {post.image && (
                      <div className="mt-3 overflow-hidden rounded-xl border border-slate-100">
                        <img
                          src={post.image}
                          alt={`Update from ${author.name}`}
                          className="max-h-96 w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          likedByMe
                            ? 'bg-rose-50 text-[#e11d48]'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            likedByMe ? 'fill-[#e11d48] text-[#e11d48]' : ''
                          }`}
                        />
                        <span className="tabular-nums">{post.likes.length}</span>
                        <span>{post.likes.length === 1 ? 'Like' : 'Likes'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
