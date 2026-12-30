"""Source of truth for all narration. Run: python tools/content.py -> src/content/practices.json
A line starting with '?' is optional: dropped first when a session is short.
All wording is original, informed by the practice ideas (not the text) of the source book."""
import json, pathlib

def L(s): return [x.strip() for x in s.strip().split("\n") if x.strip()]
def S(id, name, short, weight, instruction, lines, variant=False):
    return dict(id=id, name=name, short=short, weight=weight, instruction=instruction, lines=L(lines), variant=variant)
def V(id, title, text): return dict(id=id, title=title, lines=L(text))

settle = """
Welcome. Find a comfortable position, sitting or lying down.
Let your eyes close, or rest them softly on one spot.
You can stop at any moment. Nothing here needs to be done perfectly.
?Let the surface beneath you take your weight.
Take one easy breath in.
And let it leave in its own time.
"""
body = """
Soften the muscles around your eyes and your forehead.
Let your jaw loosen, and your tongue rest.
Allow your shoulders to drop, just a little.
?Feel your arms growing heavy and warm.
?Let your chest and your belly be soft.
Release your hips, your legs, and the soles of your feet.
"""
ret = """
Now, gently, begin to come back.
Notice the weight of your body, and the surface that supports you.
Hear the sounds of the room around you.
Move your fingers and your toes.
Take a fuller breath.
When you are ready, open your eyes, and take in the room you are really in.
"""
checkins = L("""
Simply rest here.
There is nowhere else you need to be.
If your mind has wandered, that is perfectly fine. Come back gently.
Let this be easy.
Notice your breathing, and leave it as it is.
Stay with whatever is here, without forcing anything.
Soften again wherever you have tightened.
""")

P = []
def practice(**kw): P.append(kw)

practice(id="pure", category="PURE Technique", title="PURE Technique", art="portal", featured=True,
  blurb="A five stage guided journey to explore a preferred version of yourself.",
  durations=[10,15,20,30,40], duration=20, variantLabel="What would you like to explore?", custom=True,
  variants=[
    V("confidence","Quiet confidence","Today you are exploring quiet confidence.\nThink of a moment in your day where you would like to feel more sure of yourself."),
    V("peace","Deep peace","Today you are exploring deep peace.\nThink of what an unhurried, settled day would feel like for you."),
    V("creativity","Creative flow","Today you are exploring creative flow.\nThink of something you would love to make, with no need for it to be perfect."),
    V("vitality","Strength and vitality","Today you are exploring strength and vitality.\nThink of how you would like to feel in your body as you move through a day."),
    V("connection","Warm connection","Today you are exploring warm connection.\nThink of how you would like to meet the people around you."),
    V("abundance","Sufficiency and ease","Today you are exploring a sense of enough, and ease with resources.\nThink of how you would make choices if you felt steady rather than worried."),
    V("custom","My own intention","Bring to mind the experience you wrote down.\nSay it to yourself once, in simple words, and let it be."),
  ],
  stages=[
    S("define","Define your preferred reality","Define",0.14,"Choose a quality or experience you would like to explore.", settle+"""
This is the PURE practice, a journey in imagination and attention.
First, choose what you would like to explore. Something you want to be, to do, or to have.
It helps to choose something that feels within reach, and that you are willing to live up to.
?If you are unsure, think of something you have had enough of, and turn toward its opposite.
""", variant=True),
    S("zero","Relax into Zero Point","Zero Point",0.28,"Relax the body and mind, let thoughts come and go, and rest in neutral awareness.", """
Now, let the intention go. You do not need to hold it. It will be there.
We return to stillness before we look at anything new.
"""+body+"""
Let your breathing find its own rhythm.
One by one, let go of the things you should do, and the things you must do.
They can wait. For now, they do not need you.
Thoughts may drift by, like clouds across a wide sky.
You are the sky. You do not have to chase them, or push them away.
?Let opinions and labels go quiet.
Rest as the one who notices. Neither wanting, nor resisting.
?Stay here, in the open quiet.
"""),
    S("explore","Observe the alternate self","Explore",0.22,"Let an impression of a possible version of you appear, without effort.", """
From this stillness, allow an image to appear.
A version of you for whom what you chose already feels natural.
There is no need to build it. Let it arrive, as a memory arrives.
It may be a clear picture, or only a sense, or a mood. All of these are welcome.
Look at this version of you. How are they standing, or sitting?
Where are they? Notice the light, and what is around them.
?Notice their face, and the way they breathe.
?What are they doing, simply and without strain?
Watch for a while, with friendly curiosity.
"""),
    S("embody","Enter the new viewpoint","Embody",0.24,"Look out through their eyes. Notice body sense, feeling and surroundings.", """
When it feels right, step closer.
Instead of looking at this version of you, look as them.
Let the picture surround you. See through their eyes.
Feel how this body holds itself. The shoulders. The breath. The face.
Look down at your hands. Reach out, and touch something nearby.
Notice the temperature of the air, and the sounds in this place.
?Is there a scent, or a taste?
What feels ordinary here, that once felt far away?
Let gratitude, ease, or quiet happiness come, if it wants to. Do not force it.
Enjoy being here, only for its own sake.
"""),
    S("return","Rest in fulfillment, then return","Return",0.12,"Rest in the feeling, then return to the room you are in.", """
Now rest. There is nothing to make happen.
Let the feeling settle somewhere in your body, where you can find it again.
You do not need to wait for anything, or look for signs.
Simply carry this viewpoint into ordinary life, and do what is in front of you, with care.
If one small, sensible step comes to mind, you might take it today.
"""+ret),
  ])

practice(id="zero", category="Zero Point", title="Zero Point", art="zero", featured=True,
  blurb="Relax, release and rest in a neutral state of awareness.",
  durations=[5,10,15,20], duration=10,
  stages=[
    S("settle","Settle in","Settle",0.14,"Find a comfortable position.", settle),
    S("body","Relax the body","Relax",0.18,"Let each part of the body soften.", body),
    S("breath","Observe the breath","Breathe",0.18,"Watch the breath without changing it.", """
Turn your attention to your breathing.
There is no need to change it. Let the body breathe itself.
Feel the cool air coming in, and the warmer air going out.
?Notice the small pause between one breath and the next.
"""),
    S("thoughts","Let thoughts come and go","Allow",0.18,"Thoughts may pass like clouds.", """
Thoughts will come. That is what minds do.
Let each one arrive, and let it leave, without following.
?You might notice it, the way you notice a cloud, and return to the quiet behind it.
"""),
    S("release","Release control, rest in awareness","Rest",0.22,"Nothing to do. Rest as the observer.", """
Now let go of trying to do this well.
You do not need to stop your thoughts, or reach any special state.
Stop doing anything at all, except noticing.
And even noticing happens by itself.
Nothing to gain here, and nothing to push away.
Rest in this plain, open awareness.
"""),
    S("return","Return gently","Return",0.10,"Come back to the room.", ret),
  ])

parallel_v = [
 ("success","Successful Self","This version of you has brought something meaningful to completion.\nNotice what success means to them, beyond applause."),
 ("confident","Confident Self","This version of you speaks plainly and takes up their own space.\nNotice how they meet a moment of doubt."),
 ("independent","Financially Independent Self","This version of you handles money calmly, and their needs are met.\nNotice the habits of patience and care that support this."),
 ("powerful","Physically Powerful Self","This version of you feels strong and capable in their body.\nNotice how they train, how they rest, and how they are kind to themselves."),
 ("social","Socially Confident Self","This version of you is at ease among people.\nNotice how they listen, and how they begin a conversation."),
 ("peaceful","Peaceful Self","This version of you moves through the day without rushing.\nNotice what they have chosen to leave out."),
 ("creative","Creative Self","This version of you makes things often, and enjoys the unfinished parts.\nNotice where they work, and what they make."),
 ("aware","Expanded Awareness Self","This version of you notices a great deal, and reacts very little.\nNotice the quality of their attention."),
 ("lifestyle","Ideal Lifestyle Self","This version of you lives in a way that suits them well.\nNotice their home, their mornings, and who they share them with."),
 ("wise","Future Wise Self","This version of you has lived longer, and learned from it.\nNotice how gently they look back at who you are today."),
 ("custom","My own scenario","Bring to mind the scenario you wrote.\nLet it take shape in whatever way it likes."),
]
practice(id="parallel", category="Parallel Self Exploration", title="Parallel Self Exploration", art="parallel", featured=True,
  blurb="Explore different possible versions of you and their life experiences.",
  durations=[10,15,20,30], duration=20, variantLabel="Which version will you visit?", custom=True,
  variants=[V(a,b,c) for a,b,c in parallel_v],
  stages=[
    S("relax","Become relaxed","Relax",0.18,"Settle and soften.", settle+body),
    S("imagine","Imagine an alternate version","Imagine",0.14,"Picture many paths side by side.", """
Imagine many roads running side by side, each one a different way your life could unfold.
Every road carries its own version of you.
This is a journey of imagination, and you are free to explore.
Choose one road, and let yourself drift toward it.
""", variant=True),
    S("observe","Observe their world","Observe",0.18,"Notice the environment and their behaviour.", """
Look around the place where this version of you lives.
What is the first thing you notice? A colour, a window, a sound.
Now watch this person. How do they move?
?How do they speak, and how do they stay quiet?
What do they do when something goes wrong?
"""),
    S("perspective","Explore their perspective","Perspective",0.20,"Look as them, not at them.", """
Now step inside, and look as this person.
From here, what matters most? What matters much less than you expected?
Walk through an ordinary day. How does the morning begin?
?What fills the afternoon?
?How does the evening end?
Let their emotional tone settle over you. Notice where you feel it in your body.
"""),
    S("reflect","Notice useful qualities","Reflect",0.16,"Which quality could you borrow?", """
From inside this life, notice one or two qualities that could serve you.
Not the scenery or the luck. A way of being.
If this version of you could offer one piece of advice, what might it be?
?Let the answer come in its own words.
"""),
    S("return","Return to the present","Return",0.14,"Come back, keeping what was useful.", """
Thank this version of you, and step back onto your own road.
Your life, here and now, is where anything you learned can be used.
"""+ret),
  ])

views = """
Picture your subject, a little way in front of you. Look at it from the front.
Move your attention around it, and look from behind.
Now from one side. And now from the other.
?Imagine looking from above, and then from below.
"""
subjects = [("object","An object","Choose a simple object you can picture clearly, perhaps a cup or a stone."),
 ("home","Your home","Let your subject be your home."),("money","Money","Let your subject be money. A coin, a note, or the whole idea of it."),
 ("body","Your body","Let your subject be your own body, seen with kindness."),("person","Another person","Choose another person, someone you can think about calmly."),
 ("memory","A memory","Choose a mild or pleasant memory. Leave painful ones for another kind of support."),
 ("mind","The mind","Let your subject be the mind itself, in whatever shape you give it."),("nature","Nature","Let your subject be nature. A tree, a river, or a whole landscape."),
 ("universe","The universe","Let your subject be the universe, as large as you can comfortably imagine.")]
practice(id="viewpoint", category="Multi-Viewpointing", title="Multi-Viewpointing", art="viewpoint",
  blurb="See one subject from many positions, ages and feelings.",
  durations=[10,15,20,30], duration=15, variantLabel="Choose a subject",
  variants=[V(a,b,c) for a,b,c in subjects],
  stages=[
    S("arrive","Arrive","Arrive",0.12,"Settle and choose your subject.", settle, variant=True),
    S("sides","Front, back and sides","Sides",0.18,"Move around the subject.", views),
    S("depth","Inside, close and far","Depth",0.20,"Change your distance.", """
Now imagine looking from inside it.
Look out from there. What does the world seem like?
Come out, and move very close. Notice the smallest details.
Now drift far away, until it is only a small shape among many things.
?Now be a neutral observer, with no opinion at all.
"""),
    S("eyes","Other eyes","Eyes",0.22,"Borrow other ages and feelings.", """
Look at it as you did when you were very young.
Now look as a much older version of you might.
Look as someone who loves it.
Look as someone who finds it dull.
?Look as someone who is wary of it.
Look as someone who is grateful for it.
?What appears from here that was hidden before?
"""),
    S("together","All views together","Together",0.18,"Hold several views at once.", """
Now, without straining, let several of these views be present together.
Front and back. Near and far. Young and old.
You do not need to hold every one. A wide, soft sense is enough.
Who is it that can take all of these viewpoints?
Rest as that wider observer.
"""),
    S("return","Return","Return",0.10,"Come back to your own point of view.", "Let the subject fade, and come back to your own two eyes.\n"+ret),
  ])

emotions = [("gratitude","Gratitude","Recall one small thing you are glad of today."),("joy","Joy","Recall a moment that made you smile, however small."),
 ("relief","Relief","Recall the feeling of setting down something heavy."),("confidence","Confidence","Recall a time you managed something you were unsure of."),
 ("peace","Peace","Picture a place where nothing is asked of you."),("excitement","Excitement","Think of something you are curious to discover."),
 ("appreciation","Appreciation","Bring to mind someone or something whose quality you admire."),("neutrality","Emotional neutrality","Notice whatever you feel, and let it be neither good nor bad for a while.")]
practice(id="emotion", category="Emotional Alignment", title="Emotional Alignment", art="emotion",
  blurb="Meet one emotional quality gently, without forcing it.",
  durations=[5,10,15], duration=10, variantLabel="Choose an emotion", variants=[V(a,b,c) for a,b,c in emotions],
  stages=[
    S("arrive","Arrive","Arrive",0.2,"Settle and notice how you are.", settle+"Notice how you feel right now, and allow that to be true."),
    S("recall","Invite the feeling","Invite",0.25,"Find a real, small doorway to the feeling.", "We will invite a feeling, without pushing anything else away.", variant=True),
    S("body","Feel it in the body","Feel",0.25,"Where does it live in you?", """
Where does a trace of this feeling show up in your body?
Perhaps in the chest, the face, or the hands.
Give it a little room with each breath.
If it stays faint, that is completely fine. A trace is enough.
?If another feeling is here too, it may stay.
"""),
    S("carry","Carry it","Carry",0.18,"How might you carry this into today?", "Picture one ordinary moment later today, met with a little of this quality.\n?What would you do in that moment?"),
    S("return","Return","Return",0.12,"Come back to the room.", ret),
  ])

attn = [("object","Single object","Choose one object you can see, or picture. Let your attention rest on it.\nNotice its shape, its edges, and its colour. When you drift, return."),
 ("environment","Environmental awareness","With eyes open, let your attention widen to the whole room.\nNotice what is near, what is far, and the space between."),
 ("visual","Visual attention","Keep your eyes softly open. Find five colours around you.\nThen look for shadows, and then for textures."),
 ("sound","Sound awareness","Listen to the furthest sound you can find.\nThen the nearest. Then the quiet underneath them."),
 ("body","Body awareness","Move your attention slowly from the top of your head to your feet.\nAt each place, simply notice what is there."),
 ("present","Present moment","Ask quietly, what is here right now?\nName one thing you see, one you hear, and one you feel.")]
practice(id="attention", category="Attention Training", title="Attention Training", art="attention",
  blurb="Practise directing and widening your attention.",
  durations=[5,10,15], duration=5, variantLabel="Choose a practice", variants=[V(a,b,c) for a,b,c in attn],
  stages=[
    S("arrive","Arrive","Arrive",0.18,"Sit comfortably.", "Sit comfortably, and let yourself arrive.\nTake one easy breath, and let it go."),
    S("focus","Direct your attention","Focus",0.40,"Place your attention, and return when it drifts.", "Attention is like a lamp. Where you point it, things grow clearer.", variant=True),
    S("widen","Widen","Widen",0.30,"Open to everything at once.", """
Now let your attention open wider.
Include sounds, sensations and sights together, without choosing.
Each time you notice you have drifted, that noticing is the practice.
Let your gaze and your mind be relaxed.
"""),
    S("close","Close","Close",0.12,"Finish gently.", "Let the practice end here.\nTake a fuller breath, and continue your day."),
  ])

practice(id="belief", category="Belief Exploration", title="Belief Exploration", art="belief",
  blurb="Look at a thought, the belief beneath it, and a more balanced view.",
  durations=[10,15], duration=10,
  stages=[
    S("arrive","Arrive","Arrive",0.16,"Settle.", settle),
    S("belief","Notice the belief","Notice",0.22,"Which thought keeps returning?", """
Bring to mind a thought that has been returning lately. Choose a manageable one.
Say it silently, exactly as it sounds.
Underneath it, what are you taking to be true?
"""),
    S("feel","Notice the feeling","Feel",0.18,"What does the belief bring up?", "What feeling travels with this belief?\nWhere do you notice it?\n?You do not need to fix it. Only meet it."),
    S("other","Other readings","Wonder",0.22,"What else could be true?", """
Now wonder, what else could explain what happened?
What would you say to a friend who believed this?
What evidence supports it, and what does not?
?Is there a word like always or never that could be softened?
"""),
    S("balance","A balanced belief","Balance",0.12,"Choose words you can believe.", "Find a sentence that is kinder and also honest.\nIt should be one you can actually believe. It does not need to be cheerful."),
    S("return","Return","Return",0.10,"Come back and write it down.", ret+"\nYou may like to write down what you found."),
  ])

scenes = [("beach","Ocean beach","You are standing on a wide beach. The water moves in long, slow lines.\nFeel the sand, warm on top and cool underneath."),
 ("mountain","Mountain sunrise","You are high on a mountain, just before sunrise.\nThe air is cool and clear, and the sky is beginning to turn gold."),
 ("forest","Forest","You are walking a soft path through an old forest.\nLight falls between the leaves in small moving patches."),
 ("city","Beautiful city","You are in a beautiful city in the early evening.\nWarm windows are lighting up, and voices drift from somewhere near."),
 ("home","Peaceful home","You are inside a peaceful home that feels like yours.\nThere is a favourite chair, and something comforting close by."),
 ("cosmos","Cosmic landscape","You are on a quiet world beneath an enormous sky.\nRivers of stars cross above you, slow and silent."),
 ("dream","Personal dream place","Let your own dream place form around you.\nIt may be real, remembered, or entirely invented.")]
practice(id="sensory", category="Sensory Imagination", title="Sensory Imagination", art="beach",
  blurb="Enter a scene through sight, sound, touch, scent and space.",
  durations=[10,15,20], duration=10, variantLabel="Choose a scene", variants=[V(a,b,c) for a,b,c in scenes],
  stages=[
    S("arrive","Arrive","Arrive",0.14,"Settle.", settle),
    S("sight","Enter the scene","Sight",0.20,"Look around.", "Let a scene begin to form.", variant=True),
    S("sound","Sound and touch","Touch",0.22,"Listen, then reach out.", """
What colours do you see? What catches the light?
Listen. What is the closest sound, and what is the most distant?
Reach out and touch something. Is it rough or smooth, warm or cool?
?Feel the air on your skin.
"""),
    S("scent","Scent, taste and feeling","Senses",0.20,"Let scent and emotion arrive.", """
Is there a scent here?
If there is something to eat or drink, notice its taste.
What feeling does this place give you?
"""),
    S("depth","Depth and space","Space",0.14,"Sense how far the scene goes.", "Notice what is in front of you, and what is behind you.\nSense how far this place stretches in every direction.\nWander for a while, wherever you like."),
    S("return","Return","Return",0.10,"Come back to the room.", "Let the scene grow soft, knowing you can visit again.\n"+ret),
  ])

future = [("5","5 years","Imagine a possible you, five years from now."),("10","10 years","Imagine a possible you, ten years from now."),
 ("25","25 years","Imagine a possible you, twenty five years from now."),("50","50 years","Imagine a possible you, fifty years from now, seen with great tenderness.")]
practice(id="future", category="Future Self", title="Future Self Exploration", art="future",
  blurb="Meet a wiser, more experienced possible version of yourself.",
  durations=[10,15,20], duration=15, variantLabel="How far ahead?", variants=[V(a,b,c) for a,b,c in future],
  stages=[
    S("arrive","Arrive","Arrive",0.18,"Settle.", settle+body),
    S("meet","Meet them","Meet",0.20,"Let a wiser self appear.", "This is not a prediction. It is a conversation in imagination.", variant=True),
    S("ask","Ask your questions","Ask",0.30,"Ask, then listen.", """
Sit beside this wiser self. Notice how they look at you.
Ask them, what turned out to matter?
Wait, and let an answer form.
Ask them, what was I worrying about that I could have held more lightly?
Ask them, what should I begin now?
?Ask any question of your own.
"""),
    S("view","See as them","See",0.18,"Look back at today through their eyes.", "Now look as this older self, back at the person you are today.\nWhat do you appreciate about them?\n?What would you like them to know?"),
    S("return","Return","Return",0.14,"Come back to today.", "These answers came from you. Keep what is useful.\n"+ret),
  ])

practice(id="domains", category="Domains of Existence", title="Domains of Existence", art="domains",
  blurb="A widening, philosophical journey from the body to the cosmos.",
  durations=[15,20,30], duration=20,
  stages=[
    S("body","Physical awareness","Body",0.16,"Begin with the body.", "This is an experiential and philosophical meditation, a way of playing with perspective.\n"+settle+"Feel your body, its weight and its warmth. This is the nearest circle."),
    S("self","Personal identity","Self",0.14,"Your name, your story.", "Around the body is the person. Your name, your story, your likes and dislikes.\nNotice them with interest. You have them, and you are also noticing them."),
    S("others","Relationships and groups","Others",0.18,"Widen to people and communities.", """
Widen the circle to the people close to you.
Widen it again to the groups you belong to, at work, at home, in your community.
?And wider still, to your whole society, with all its different lives.
"""),
    S("earth","Earth and stars","Cosmos",0.22,"Widen to the planet and beyond.", """
Now sense the whole earth, turning, with its oceans and forests and countless living things.
Widen to the sun and the planets that circle it.
Imagine the great wheel of our galaxy, one among very many.
?Let your imagination reach as far as it likes, across the whole universe.
"""),
    S("observer","Observer awareness","Observer",0.18,"Who is aware of all this?", "Who is aware of all these circles?\nRest as that awareness, wide and quiet.\nSmall concerns can be seen from here, without being dismissed."),
    S("return","Return inward","Return",0.12,"Come home, circle by circle.", "Now come home, circle by circle. Galaxy, earth, people, person, body.\n"+ret),
  ])

movies = [("career","A different career","Picture a film in which you chose a different kind of work."),("lifestyle","A different lifestyle","Picture a film in which your days are arranged quite differently."),
 ("decision","A different decision","Picture a film that begins where you chose the other way."),("confident","A more confident you","Picture a film in which you trusted yourself a little more."),
 ("peaceful","A more peaceful life","Picture a film with more room to breathe.")]
practice(id="movies", category="Movies of Life", title="Movies of Life", art="movies",
  blurb="Play a different life as a film, compare, and keep the lessons.",
  durations=[10,15,20], duration=15, variantLabel="Which film?", variants=[V(a,b,c) for a,b,c in movies],
  stages=[
    S("arrive","Take your seat","Arrive",0.16,"Settle into the quiet cinema.", settle+"Imagine sitting in a quiet cinema, in a comfortable seat."),
    S("watch","Watch the film","Watch",0.24,"See it as an audience member.", "The screen begins to glow.\nWatch the opening scene.", variant=True),
    S("enter","Step into the film","Enter",0.22,"Play the leading role.", "Now step through the screen, and play the leading role.\nWhat does a normal day in this film feel like?\nWhat is better here?\nWhat is harder here? Every life has something."),
    S("compare","Compare","Compare",0.24,"Two films side by side.", "Return to your seat, and put two films side by side. This one, and your present life.\nWhat does the other film have that you value?\nWhat does your present film have that you would not trade?\nWhat one lesson could cross from one to the other?"),
    S("return","Return","Return",0.14,"The lights come up.", "The lights come up.\n"+ret),
  ])

practice(id="relax", category="Foundation", title="Gentle Relaxation", art="forest",
  blurb="A simple introduction: settle, soften and breathe.",
  durations=[5,10,15], duration=5,
  stages=[
    S("arrive","Arrive","Arrive",0.22,"Settle.", settle),
    S("body","Soften the body","Soften",0.34,"Release each part.", body+"?Let your whole body rest at once."),
    S("breath","Breathe","Breathe",0.30,"Count the breaths if you like.", "Notice each breath as it comes.\nIf it helps, silently count one on the way out, then two, up to ten, and begin again.\nIf you lose count, simply start at one."),
    S("return","Return","Return",0.14,"Come back.", ret),
  ])

grounding = L("""
Let's come back together. Open your eyes, if they are closed.
Look around the room, and name three things you can see.
Press your feet into the floor, and feel your hands.
Take one comfortable breath. You are here, and you can take all the time you need.
""")
out = dict(practices=P, checkins=checkins, grounding=grounding,
  preview="Hello. I will be your guide. Take one easy breath, and let your shoulders soften.")
pathlib.Path("src/content/practices.json").write_text(json.dumps(out, indent=1))
