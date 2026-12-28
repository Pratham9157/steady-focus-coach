// Words in the sky during a focus session. The quotes were checked against their sources on Wikiquote
export const QUOTES=[
  ['If I have seen further, it is by standing on the shoulders of giants.','Isaac Newton'],
  ['What stands in the way becomes the way.','Marcus Aurelius'],
  ['While we are postponing, life speeds by.','Seneca'],
  ['A journey of a thousand miles starts with a single step.','Lao Tzu'],
  ['The best prize that life offers is the chance to work hard at work worth doing.','Theodore Roosevelt'],
  ['Genius is one percent inspiration, ninety-nine percent perspiration.','Thomas Edison'],
  ['Chance favours only the prepared mind.','Louis Pasteur'],
  ['Great things are not done by impulse, but by a series of small things brought together.','Vincent van Gogh'],
  ['We are what we repeatedly do. Excellence, then, is not an act but a habit.','Will Durant'],
  ['Attention is the rarest and purest form of generosity.','Simone Weil'],
  ['You can’t use up creativity. The more you use, the more you have.','Maya Angelou'],
  ['The butterfly counts not months but moments, and has time enough.','Rabindranath Tagore'],
  ['Arise, awake and stop not till the goal is reached.','Swami Vivekananda'],
  ['Keep moving. Let nothing slow you up.','Martin Luther King Jr.'],
  ['You must do the thing you think you cannot do.','Eleanor Roosevelt'],
  ['I have no special talents. I am only passionately curious.','Albert Einstein'],
  ['We can only see a short distance ahead, but we can see plenty there that needs to be done.','Alan Turing'],
  ['First say to yourself what you would be; and then do what you have to do.','Epictetus'],
  ['A man who dares to waste one hour of time has not discovered the value of life.','Charles Darwin'],
  ['Never give in except to convictions of honour and good sense.','Winston Churchill'],
  ['Talk is cheap. Show me the code.','Linus Torvalds'],
  ['I’ve failed over and over and over again in my life. And that is why I succeed.','Michael Jordan'],
  ['A wealth of information creates a poverty of attention.','Herbert A. Simon'],
  ['Do not think of today’s failures, but of the success that may come tomorrow.','Helen Keller'],
  ['How wonderful it is that no one has to wait, but can start right now to gradually change the world!','Anne Frank'],
  ['Dreams transform into thoughts and thoughts result in action.','A. P. J. Abdul Kalam'],
  ['Success can come to you by courageous devotion to the task lying in front of you.','C. V. Raman'],
  ['The most difficult thing is the decision to act. The rest is merely tenacity.','Amelia Earhart'],
  ['Iron rusts from disuse; even so does inaction sap the vigour of the mind.','Leonardo da Vinci'],
  ['After climbing a great hill, one only finds that there are many more hills to climb.','Nelson Mandela'],
  ['Every individual has a role to play. Every individual makes a difference.','Jane Goodall'],
  ['How we spend our days is, of course, how we spend our lives.','Annie Dillard'],
  ['What I cannot create, I do not understand.','Richard Feynman'],
  ['No need to hurry. No need to sparkle. No need to be anybody but oneself.','Virginia Woolf'],
  ['We must have perseverance and above all confidence in ourselves.','Marie Curie'],
  ['All we have to decide is what to do with the time that is given us.','J. R. R. Tolkien'],
];
// Praise for what you really did. `half`: how many half hours of this session are over
const PRAISE=[
  ['You started. That was the hardest part.','You showed up. That counts.','You chose this over everything else you could be doing.','One thing at a time. You’re doing it.','This is how it gets done, and you’re doing it.'],
  ['Half an hour of real work. That’s yours now.','Thirty minutes in, and you’re still here. Well done.','You found your pace. It suits you.','Half an hour without giving in. Strong.'],
  ['A full hour. That takes real discipline.','One hour of deep work. Be proud of that.','You kept going when stopping was easy.'],
  ['An hour and a half. Very few things can resist that.','Ninety minutes of focus. That is outstanding.','Look how far you have come today. That was you.'],
];
export function praise(half,{streak,minutes,tasks,better}){
  const l=[...PRAISE[Math.min(half,PRAISE.length-1)]];
  if(streak>1)l.push(`${streak} days in a row. You keep your word to yourself.`);
  if(minutes>=60)l.push(`${minutes} focused minutes today. That adds up.`);
  if(tasks>1)l.push(`${tasks} tasks finished today. You’re on a roll.`);
  if(better)l.push('More focus this week than last week. It’s working.');
  return l;
}
