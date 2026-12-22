import type { GiftId, UserProfile } from '../types';

const GIFT_REPLIES: Record<GiftId, string[]> = {
  rose: [
    'A red rose?! You definitely know how to make an entrance.',
    'Oh, that actually made me smile. Thank you so much!',
    'Classic romance — I appreciate that more than you know.',
  ],
  cocktail: [
    'Cheers! Now we obviously have to grab a real one this weekend.',
    'Is that an espresso martini? You have excellent taste.',
    'First round is officially on you — deal!',
  ],
  diamond: [
    'Wait a second, a diamond?! Are you trying to become my favourite person on here?',
    'Seriously spoiled right now. Thank you — you have my full attention!',
    'Whoa, major gesture! Coffee on me next time you are near my city.',
  ],
  car: [
    'A sports car?! Okay, officially legendary. Where are we driving first?',
    'You just broke the leaderboard! That made my whole evening.',
    'Now that is how you win someone over. Road trip down the coast?',
  ],
};

const WINK_REPLIES: string[] = [
  'Right back at you 😉 — caught my eye too!',
  'Ooh a classic wink! Smooth move.',
  'Ha, love a bold opener! How is your day going?',
];

const FLIRT_REPLIES: string[] = [
  'A Luv-Flirt?! Okay, officially blushing over here. Coffee soon?',
  'You definitely know how to skip the small talk! Tell me more about you.',
  'Consider my attention officially grabbed! Trying to buy me on Pets next?',
];

const TEXT_REPLIES: string[] = [
  'Ha, I really like your energy! What are you getting up to this weekend?',
  'That sounds brilliant — I was just thinking about something similar earlier.',
  'Always good to chat with someone fun on here. Have a favourite spot in your city?',
  'Honestly made me laugh. Coffee or drinks sometime?',
  'Love that! Are you more of a spontaneous plans person or an itinerary planner?',
];

const USER_FLAVOR: Record<string, string[]> = {
  u_chloe: [
    'Just got back from a quick run near Brick Lane — totally needed that message!',
    'If you know a good flat white spot, we will get along instantly.',
  ],
  u_marcus: [
    'Just finished a bouldering session in Ancoats. Good timing!',
    'Putting a classic soul record on and catching up on messages.',
  ],
  u_priya: [
    'Testing a new pasta recipe for Friday supper club — wish me luck!',
    'Love a good chat mid-afternoon between design critiques.',
  ],
  u_oliver: [
    'Just wrapped up lunch service at the kitchen. Cuppa and a breather!',
    'Always up for swapping trail routes or good gig recommendations.',
  ],
  u_sophie: [
    'The harbour looks unreal today in Bristol. How is your afternoon going?',
    'Definitely saving a seat at the indie cinema if you ever visit.',
  ],
  u_tariq: [
    'Taking a quick break from the studio synth setup. Always down to talk music or ramen.',
    'Shot a roll of film down by Camden Lock earlier — good vibes all day.',
  ],
};

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function buildSimulatedReply(
  recipient: UserProfile,
  senderName: string,
  sentText: string,
  giftId?: GiftId,
  kind?: 'text' | 'gift' | 'wink' | 'flirt'
): string {
  if (giftId) {
    return pick(GIFT_REPLIES[giftId]);
  }
  if (kind === 'wink') {
    return pick(WINK_REPLIES);
  }
  if (kind === 'flirt') {
    return pick(FLIRT_REPLIES);
  }
  const lower = sentText.toLowerCase();
  if (lower.includes('hi') || lower.includes('hey') || lower.includes('hello')) {
    return `Hey ${senderName.split(' ')[0]}! Nice to hear from you. ${pick(
      USER_FLAVOR[recipient.id] ?? TEXT_REPLIES
    )}`;
  }
  if (lower.includes('coffee') || lower.includes('drink') || lower.includes('meet')) {
    return `Yes please! ${recipient.city} has some brilliant little spots — when are you free?`;
  }
  if (lower.includes('pet') || lower.includes('adopt') || lower.includes('buy')) {
    return `Haha, keeping an eye on my Pet Value I see! Try not to let anyone outbid you.`;
  }
  const pool = [...(USER_FLAVOR[recipient.id] ?? []), ...TEXT_REPLIES];
  return pick(pool);
}
