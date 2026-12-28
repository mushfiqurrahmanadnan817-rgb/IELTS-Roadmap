import { useState } from 'react';
import { Bookmark, Heart, MessageCircle, Mic, Plus, Users, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { DifficultyLevel } from '../types/ielts';

export function CircleView() {
  const {
    state,
    addCommunityPost,
    toggleLikePost,
    toggleSavePost,
    addCommentToPost,
    createSpeakingRoom,
    toggleJoinRoom,
  } = useStore();
  const [tab, setTab] = useState<'feed' | 'rooms' | 'saved'>('feed');
  const [composerOpen, setComposerOpen] = useState(false);
  const [postKind, setPostKind] = useState<'Text' | 'Voice' | 'Tip'>('Tip');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [roomModal, setRoomModal] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');
  const [roomTopic, setRoomTopic] = useState('');
  const [roomLevel, setRoomLevel] = useState<DifficultyLevel>('Intermediate');

  const handlePublish = () => {
    if (!postBody.trim()) return;
    addCommunityPost({
      author: state.studentName,
      initials: state.studentName.slice(0, 2).toUpperCase(),
      avatarTint: '#EDF4F0',
      kind: postKind,
      title: postTitle.trim() || 'Daily English reflection',
      body: postBody.trim(),
      durationLabel: postKind === 'Voice' ? '00:58 voice clip' : undefined,
    });
    setPostTitle('');
    setPostBody('');
    setComposerOpen(false);
  };

  const handleCreateRoom = () => {
    if (!roomTitle.trim()) return;
    createSpeakingRoom(roomTitle.trim(), roomTopic.trim() || 'IELTS Speaking Part 2', roomLevel);
    setRoomTitle('');
    setRoomTopic('');
    setRoomModal(false);
  };

  const shownPosts =
    tab === 'saved' ? state.communityPosts.filter((p) => p.savedByMe) : state.communityPosts;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
            English, with <span className="italic font-normal text-[#A24E5B]">your people.</span>
          </h1>
          <p className="text-sm text-[#525854] mt-1.5">
            Share study reflections, voice notes, and join live peer Speaking Rooms.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
            {(['feed', 'rooms', 'saved'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                  tab === t ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
                }`}
              >
                {t === 'rooms' ? 'Speaking Rooms' : t}
              </button>
            ))}
          </div>

          <button
            onClick={() => (tab === 'rooms' ? setRoomModal(true) : setComposerOpen(true))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9F3E4E] text-white text-xs font-medium hover:bg-[#84303E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {tab === 'rooms' ? 'Create room' : 'New post'}
          </button>
        </div>
      </div>

      {tab === 'rooms' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {state.speakingRooms.map((room) => (
            <div
              key={room.id}
              className="bg-white border border-[#E8E4DC] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <p className="text-xs text-[#616763]">
                  {room.level} · Hosted by {room.host}
                </p>
                <h3 className="font-editorial text-2xl text-[#1E2320]">{room.title}</h3>
                <p className="text-xs text-[#525854]">Topic: {room.topic}</p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#EFECE5]">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#616763] tabular-nums">
                  <Users className="w-3.5 h-3.5" />
                  {room.participants}/{room.maxParticipants}
                </span>
                <button
                  onClick={() => toggleJoinRoom(room.id)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    room.joined
                      ? 'bg-[#EDF4F0] text-[#1D3B31]'
                      : 'bg-[#24473B] text-white hover:bg-[#1B372E]'
                  }`}
                >
                  {room.joined ? 'Joined (Leave)' : 'Join room'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-5 max-w-3xl">
          {shownPosts.length === 0 ? (
            <div className="bg-white border border-[#E8E4DC] rounded-xl p-10 text-center text-sm text-[#616763]">
              No saved posts yet. Bookmark any helpful tip from the community feed.
            </div>
          ) : (
            shownPosts.map((post) => (
              <article key={post.id} className="bg-white border border-[#E8E4DC] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold text-[#1E2320]"
                      style={{ backgroundColor: post.avatarTint }}
                    >
                      {post.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1E2320]">{post.author}</p>
                      <p className="text-xs text-[#7C827D]">
                        {post.kind} · {post.createdAt}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleSavePost(post.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      post.savedByMe ? 'text-[#24473B] bg-[#EDF4F0]' : 'text-[#7C827D] hover:bg-[#F4F1EA]'
                    }`}
                    aria-label="Save post"
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  <h3 className="font-editorial text-2xl text-[#1E2320]">{post.title}</h3>
                  <p className="text-sm text-[#3F4541] leading-relaxed">{post.body}</p>
                  {post.durationLabel && (
                    <div className="mt-2 px-4 py-3 rounded-lg bg-[#FAF8F3] border border-[#E8E4DC] flex items-center gap-3 text-xs text-[#525854]">
                      <Mic className="w-4 h-4 text-[#9F3E4E]" />
                      <span>{post.durationLabel}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-5 pt-3 border-t border-[#EFECE5] text-xs text-[#616763]">
                  <button
                    onClick={() => toggleLikePost(post.id)}
                    className={`inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
                      post.likedByMe ? 'text-[#9F3E4E] font-medium' : 'hover:text-[#1E2320]'
                    }`}
                  >
                    <Heart className="w-4 h-4" />
                    {post.likes}
                  </button>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <MessageCircle className="w-4 h-4" />
                    {post.comments.length}
                  </span>
                </div>

                {post.comments.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {post.comments.map((c) => (
                      <div key={c.id} className="text-xs bg-[#FAF9F6] px-3.5 py-2 rounded-lg">
                        <span className="font-semibold text-[#1E2320]">{c.author}</span>{' '}
                        <span className="text-[#525854]">{c.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={commentDrafts[post.id] || ''}
                    onChange={(e) =>
                      setCommentDrafts((p) => ({ ...p, [post.id]: e.target.value }))
                    }
                    placeholder="Write a supportive reply…"
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E0DBD0] focus:outline-none focus:border-[#24473B]"
                  />
                  <button
                    onClick={() => {
                      const val = (commentDrafts[post.id] || '').trim();
                      if (!val) return;
                      addCommentToPost(post.id, val);
                      setCommentDrafts((p) => ({ ...p, [post.id]: '' }));
                    }}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#F4F1EA] hover:bg-[#E7E2D8] text-[#1E2320] cursor-pointer"
                  >
                    Reply
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Post Composer Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E4DC] rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#1E2320]">Create something</h2>
              <button onClick={() => setComposerOpen(false)} className="p-1 text-[#616763] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2">
              {(['Tip', 'Text', 'Voice'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setPostKind(k)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    postKind === k
                      ? 'bg-[#24473B] text-white border-[#24473B]'
                      : 'bg-[#FAF9F6] text-[#3F4541] border-[#E0DBD0]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <input
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Title (optional)"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#DDD8CE]"
            />
            <textarea
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              rows={4}
              placeholder="A small moment. A big thought. Start anywhere."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 text-xs rounded-lg border border-[#DDD8CE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handlePublish}
                className="px-5 py-2 text-xs font-medium rounded-lg bg-[#9F3E4E] text-white cursor-pointer"
              >
                Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room Modal */}
      {roomModal && (
        <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E4DC] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#1E2320]">Create Speaking Room</h2>
              <button onClick={() => setRoomModal(false)} className="p-1 text-[#616763] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
              placeholder="Room name (e.g. Evening Cue Card Circle)"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#DDD8CE]"
            />
            <input
              value={roomTopic}
              onChange={(e) => setRoomTopic(e.target.value)}
              placeholder="Speaking topic"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#DDD8CE]"
            />
            <select
              value={roomLevel}
              onChange={(e) => setRoomLevel(e.target.value as DifficultyLevel)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="IELTS Level">IELTS Level</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRoomModal(false)}
                className="px-4 py-2 text-xs rounded-lg border border-[#DDD8CE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateRoom}
                className="px-5 py-2 text-xs font-medium rounded-lg bg-[#24473B] text-white cursor-pointer"
              >
                Launch room
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
