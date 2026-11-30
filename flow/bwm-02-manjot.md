# bwm-02 with Manjot's face: Google Flow brief

Consent: Manjot approved an AI likeness of his face for this reel (confirmed by Atharva, 30 Nov 2026).
Caption must say "Contains AI-generated scenes". A voice clone also needs his OK (see Voice).

## Look (matched to his real reels)

Podcast set: pure black background, black podcast mic on a boom arm in front of him, wooden desk,
a mug on the desk. Manjot: Sikh man, maroon turban, full black beard, plain black t-shirt.
Edit style: white uppercase captions with red highlight words, green pill stickers, red stamp
labels, beige numbered tags, "Comment <WORD>" end.

Reference stills (face, no overlays): `flow/manjot-ref/manjot-ref-1..6.jpg` (git-ignored).
Voice sample (his lines only, 32 s): `flow/manjot-ref/manjot-voice-sample.mp3` (git-ignored).

## Edit plan (~32 s)

| # | Source | Shot | Line |
|---|---|---|---|
| A1 | Flow, Manjot | At the podcast mic, raises eyebrow | "Chai banne mein chaar minute lagte hain. Maine utne mein ek app bana diya." |
| B1 | bwm-02-s1 | Chai boiling macro (2.5 s) | |
| A2 | Flow, Manjot | At the mic, counts on fingers | "Prompt likha. Plan approve kiya. App live. Ye hai Buildify." |
| B2 | bwm-02-s4 | Phone with habit tracker (3 s) | |
| A3 | Flow, Manjot | Leans in, glass of chai in hand | "Coding seekhna band mat karo. Bas shuruaat yahin se karo." |
| B3 | bwm-02-s3 | Chai pour (2.5 s) | |
| A4 | Flow, Manjot | Smiles, points at camera | "Agar dus minute mein app ban sakta, tum kya banate? Comment BUILD." |
| End | edit | "Comment BUILD" card | |

## Voice

Flow can't copy a real person's voice; Veo speaks in its own voice. Keep the timing and swap the
voice afterwards:
1. Best: Manjot re-records the four lines himself.
2. Or (only with his OK): ElevenLabs Voice Changer (speech-to-speech) with an Instant Voice Clone
   made from `manjot-voice-sample.mp3`. Run each Flow clip's audio through it; timing and lip-sync
   stay the same.

## Prompt for Claude in Chrome

```
In Google Flow (labs.google/flow), create project "bwm-02-manjot". Do not post or share anything.
Budget: 4 scenes x up to 2 takes = 8 clips max; ask me before spending more.

For each scene: new clip with "Ingredients to Video". Add the 6 reference photos manjot-ref-1.jpg ... manjot-ref-6.jpg as the ingredient for the man. Aspect 9:16, 8 seconds, highest-quality model that supports ingredients with audio (tell me which one; if speech isn't available with ingredients, stop and tell me). Paste the prompt exactly; turn off prompt enhancement. Generate up to 2 takes and keep the one where the face and turban match the photos best, lips match the words, hands look normal, no text appears. If neither works, mark FAILED. Download the kept clip as MP4 at the highest resolution, named bwm-02-manjot-a<N>.mp4.

STYLE (end of every prompt): Realistic podcast video, vertical. The man from the reference photos: Sikh man in his early 30s, maroon turban, full black beard, plain black t-shirt. He sits at a wooden desk behind a black podcast microphone on a boom arm, pure black background, soft key light from the front-left, shallow depth of field, static camera at chest height. He speaks casual Hinglish to the camera, confident and playful. No on-screen text, no subtitles, no music.

a1: Medium close-up. He leans toward the mic, raises one eyebrow and says: "Chai banne mein chaar minute lagte hain. Maine utne mein ek app bana diya." Then a small smug smile.

a2: Medium close-up. He counts on his fingers, quick and punchy, and says: "Prompt likha. Plan approve kiya. App live. Ye hai Buildify."

a3: Close-up. He holds a small glass of masala chai, leans in, serious then warm, and says: "Coding seekhna band mat karo. Bas shuruaat yahin se karo."

a4: Medium close-up. He sits back, grins, points at the camera and says: "Agar dus minute mein app ban sakta, tum kya banate? Comment BUILD."

When done, list each file saved, the model used and any scene that FAILED and why.
```
