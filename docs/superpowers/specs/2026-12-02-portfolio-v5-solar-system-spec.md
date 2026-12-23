# Portfolio v5: Solar System Homepage — Build Spec

**Date:** 2026-12-02
**Status:** Ready for agent
**Author:** Pristian Budi Dharmawan
**Visual reference:** the approved concept artifact (Portfolio v5 concept, `.omc/artifacts/portfolio-concept/`, published as a private artifact). It is the source of truth for layout, motion and copy. Do not redesign what it already settles.
**Content source:** the CV, October 2026 (Harvard format). Nothing that is not on the CV goes on the site.

---

## Problem Statement

Recruiters and hiring managers who open the portfolio today cannot quickly answer the questions they came with. Who is this person, where do they work now, what do they actually do, which skills match the role, and where did they study? The current homepage has these problems:

- It uses an older, wizard-voice copy set and four planets that map to About, Work, Ventures and Skills.
- It gives a whole planet to a bare list of skill tags.
- It treats someone else's company (Gaussian) as the owner's "venture".
- It shows content that is not on the CV (Weeknd, a Best Paper Award).
- It hides education and leadership inside About.
- Its planets are flat-coloured dots that look tiny next to their labels.
- Its hover preview can stay stuck open after a click.
- Its LinkedIn and Résumé links point to GitHub.
- On phones it falls back to a static diagram.

The owner wants the site to read as a backend engineer focused on system architecture, software engineering and DevOps. It should state facts plainly, use digits for numbers, and keep a solar system that feels real rather than illustrated.

## Solution

Rebuild the homepage to match the approved concept.

**The scene**
- A full-viewport three.js solar system is the hero and the navigation.
- It has six planets in true order from the Sun, Mercury to Saturn. Each carries one section:

  | Planet | Section |
  |---|---|
  | Mercury | About |
  | Venus | Work |
  | Earth | What I do |
  | Mars | Skills |
  | Jupiter | Organisation |
  | Saturn | Education |

- Planets use real surface maps, axial tilt and spin. Saturn has its real ring texture.
- The camera frames the system large on the right of the hero. The name, "Pristian Budi Dharmawan", is set bottom-left with one role line under it.

**The intro**
- A short intro of about 5.5 s follows the accepted scientific order:
  1. The Big Bang, then expansion and cooling.
  2. The first stars.
  3. A collapsing solar nebula and a spinning disk.
  4. The Sun ignites.
  5. Planets form from the disk.
  6. The leftover gas clears.
- It plays once per session and can be skipped. Reduced motion skips it.

**Navigation**
- Hovering a planet opens a small preview of its section.
- Clicking a planet, or pressing 1 to 6, flies the camera in. The planet's name rises over the scene and the section opens in a side drawer.
- Previous and Next walk the planets in order. Esc returns home.

**One screen**
- The homepage does not scroll. The solar system is the whole page, and all content lives in the section panels. (Changed by the owner, 2026-12-15; this replaces the scrolling page described in user story 17 and under "Page below the scene".)

**Phones**
- Capable phones get a light version of the scene.
- Other phones get a CSS solar system whose planets still orbit.
- Below either version, six 44px section buttons open each section in a bottom-sheet dialog.

## User Stories

### Recruiter and hiring manager: reading

1. As a recruiter, I want the name and one role line ("Backend engineer. Security and architecture.") on the first screen, so that I know who this is in five seconds.
2. As a recruiter, I want quick facts at the top of About, so that I can screen without reading paragraphs. The facts are role, experience ("Almost 3 years, since February 2024"), sectors, focus ("System architecture, software engineering, DevOps") and languages.
3. As a recruiter, I want experience written with digits ("almost 3 years", "within 1 year", "28 API endpoints"), so that numbers are scannable.
4. As a recruiter, I want every role on the CV listed newest first, so that I see the full timeline. That is ClaimMind, Gaussian, PT Kalbe Farma Tbk, and the Kalbe Farma internship. *(Changed 2026-12-23, owner: one entry per company, with its roles on a timeline, and no "part-time" label.)*
5. As a recruiter, I want each work entry to show the company name first and the role second, so that I can match employers at a glance.
6. As a recruiter, I want dates on every entry, so that I can judge tenure and overlap.
7. As a hiring manager, I want the full CV bullets for each role, with their numbers, so that I can judge scope. Examples: 288 tests, a 12-hospital group, 3 business units, 150+ flows, 7 interns.
8. As a hiring manager, I want a "What I do" section, so that I understand the four kinds of work this person delivers. The four areas are:
   - system architecture
   - application security
   - backend and data
   - regulated delivery and people
9. As a hiring manager, I want each "What I do" area backed by concrete evidence from the CV, so that the claims are verifiable.
10. As a recruiter, I want skills grouped exactly as on the CV, so that I can match them against a job ad. The groups are:
    - Architecture and analysis
    - Security
    - Consulting and delivery
    - Technical
    - AI and compliance
    - Languages
11. As a hiring manager, I want each skill group to say where it was used, so that the skills are not just keywords.
12. As a recruiter, I want an Organisation section for the GDSC BINUS Malang Chapter Lead role, so that I see leadership outside paid work. It covers growth from 20 to 500+ members, a 26-person team, 8 events and 1,000+ attendees.
13. As a recruiter, I want an Education section, so that I can confirm the degree. It shows BINUS University, Computer Science, summa cum laude, GPA 3.94 / 4.00, Sep 2021 to Aug 2025.
14. As a recruiter, I want working GitHub, LinkedIn, Email and Résumé links in the top bar, so that I can follow up immediately.
15. As a recruiter, I want only facts that are on the CV, so that the site and the CV never contradict each other. *(Changed 2026-12-23, owner: the owner's own records count too, for the thesis and the award. Security methods, findings and incidents stay off the site.)*
16. As a recruiter outside Indonesia, I want a small live clock in the top bar showing "HH:MM UTC+07:00", so that I know a sensible time to reach out without a city being published.
17. As a recruiter, I want the same content as one plain scrolling page under the scene, so that I can read everything without operating the 3D scene.
18. As a recruiter, I want the page title and description to name the role and focus, so that search and link previews are accurate.

### Visitor: the scene

19. As a visitor, I want a solar system that looks real, with real surface maps, tilt and spin, so that the site feels crafted rather than illustrated.
20. As a visitor, I want the planets in their real order from the Sun (Mercury, Venus, Earth, Mars, Jupiter, Saturn), so that the model is correct.
21. As a visitor, I want planets large enough to read next to their labels, so that the system does not look like dots.
22. As a visitor, I want the system framed large on the right of the hero and centred vertically between the top bar and the hint, so that it balances the name on the left.
23. As a visitor, I want each planet labelled with its section name, so that I know where each one leads.
24. As a visitor, I want labels that never overlap each other or Saturn's ring, so that every label stays readable as the planets orbit.
25. As a visitor, I want a small hint, "Pick a planet, or press 1–6", so that I know the scene is the navigation.
26. As a visitor, I want orbits to slow down when my pointer is near a planet, so that I can catch it.
27. As a visitor, I want a hover preview that expands a planet's label with a one-line teaser (for example "Work: ClaimMind, Gaussian, Kalbe Farma"), so that I can see what is inside before clicking.
28. As a visitor, I want the hover preview to close when I move away or after I click, so that it never stays stuck open.
29. As a visitor, I want to click a planet or its label to fly the camera to it, so that opening a section feels like travelling.
30. As a visitor, I want the planet's real name (for example "Venus") to rise large over the scene as the camera lands, with the section name under it, so that I know where I am.
31. As a visitor, I want the section to open in a side drawer halfway through the flight, so that the content arrives with the camera.
32. As a visitor, I want Previous and Next buttons that name the neighbouring sections, so that I can walk all six without going home.
33. As a visitor, I want a Close button and Esc to fly back home, so that I can leave a section easily.
34. As a visitor, I want interrupted transitions to stay smooth, for example pressing Next twice quickly, so that the scene never glitches.
35. As a visitor, I want a theme toggle in the top bar, so that I can switch between dark and light.

### Visitor: the intro

36. As a first-time visitor, I want an intro that follows the real order of events, so that it is dramatic without being wrong. The order is:
    - "13.8 billion years ago", a hot dense point
    - space expands and cools from white to red
    - the first stars switch on
    - "4.6 billion years ago", a cloud collapses into a spinning disk
    - the Sun ignites
    - dust gathers into rings and planets form from the disk, not from the Sun
    - the young Sun clears the leftover gas
    - the name arrives
37. As a visitor, I want any key or click to skip the intro, so that I am never forced to wait.
38. As a returning visitor in the same session, I want a short fade instead of the full intro, so that it does not repeat.
39. As a visitor who prefers reduced motion, I want the intro skipped, flights replaced by cuts and orbits still, so that nothing moves that I did not ask for.
40. As a photosensitive visitor, I want at most one flash and never more than three flashes a second, so that the intro is safe to watch.

### Keyboard and assistive technology

41. As a keyboard user, I want each planet label to be a real button in the tab order, so that I can reach every section.
42. As a keyboard user, I want the hover preview to open when I Tab onto a label, so that I get the same information as mouse users.
43. As a keyboard user, I want keys 1 to 6 to open the planets in order, and Left and Right to walk them when a section is open, so that I can navigate quickly.
44. As a keyboard user, I want focus to return to the planet's label when I close a section, so that I do not lose my place.
45. As a mouse user, I want focus return not to leave a preview open after a mouse close, so that the scene stays clean.
46. As a screen reader user, I want the scene described ("Solar system: six planets, Mercury to Saturn…") and decorative motion hidden, so that I hear only what matters.
47. As a screen reader user, I want the side drawer and the phone dialog to have proper names and roles, so that I know which section I am in.
48. As any user, I want visible focus rings on every control, so that I can see where I am.
49. As any user, I want text contrast of at least 4.5:1 and a type floor of 14px, so that everything is readable.

### Phones

50. As a phone visitor, I want the same name and role line at the top, so that the first screen says the same thing.
51. As a phone visitor on a capable device, I want a light version of the 3D scene, so that the identity carries to mobile. Capable means WebGL2, 4+ cores and no Save-Data.
52. As a phone visitor on a less capable device, I want a CSS solar system whose planets still orbit, so that the hero never looks frozen.
53. As a phone visitor, I want six 44px section buttons under the system, so that I can open any section with my thumb.
54. As a phone visitor, I want each section to open in a bottom sheet that behaves as a modal dialog, so that I can read it and close it with the button, the backdrop or Esc. It traps focus and makes the page behind it inert.
55. As a phone visitor, I want the contact links under the buttons, so that I can follow up from my phone.

### Robustness and performance

56. As a visitor without WebGL, or whose WebGL context is lost, I want the CSS solar system with the same buttons and keys, so that the site still works. (Changed by the owner, 2026-12-23: after a loss, the 3D scene is drawn again first. The CSS system appears only when WebGL cannot start or keeps failing.)
57. As a visitor on a slow device, I want the pixel ratio to step down and back up automatically, capped at 1.5, so that the frame rate stays smooth.
58. As a visitor, I want the scene to pause when it is scrolled out of view or the tab is hidden, so that it does not drain my battery.
59. As a visitor, I want planet surfaces to load progressively: each planet shows its flat colour until its map arrives, so that the scene appears immediately.
60. As a visitor, I want deep links (for example `/home#work`) to open a section directly, and Back to close it, so that I can share a section.
61. As a visitor, I want a contact link that is not configured to be hidden, rather than opening the wrong page, so that I never land somewhere unexpected.

### Owner

62. As the owner, I want all content in one typed content module derived from the CV, so that updating the site means editing data, not components.
63. As the owner, I want the texture credit line ("Planet textures: Solar System Scope, CC BY 4.0") on the page, so that the licence is honoured.
64. As the owner, I want no city, country, availability, phone number or private reasons for leaving on the site, so that my privacy is kept.
65. As the owner, I want unused packages and old content files removed, so that the bundle and codebase stay lean.
66. As the owner, I want each build phase delivered separately and approved before the next starts, so that nothing changes without my say.

## Implementation Decisions

### Information architecture

**Six sections on six planets, in true order from the Sun.** Each planet entry carries its planet name, section name, one-line teaser, real tilt in degrees, a visual spin rate, an orbit radius, a size, an orbit speed and a start angle:

| Planet | Section | Teaser |
|---|---|---|
| Mercury | About | "Profile, almost 3 years" |
| Venus | Work | "ClaimMind, Gaussian, Kalbe Farma" |
| Earth | What I do | "System architecture, security, backend" |
| Mars | Skills | "6 groups, and where each was used" |
| Jupiter | Organisation | "GDSC BINUS Malang, Chapter Lead" |
| Saturn | Education | "BINUS University, summa cum laude" |

The final framing values from the prototype are below. Apparent size beats scale accuracy:

```
Mercury r 2.2  size .36  tilt 0.03  spin .02
Venus   r 3.2  size .50  tilt 177.4 spin .01   (retrograde via tilt)
Earth   r 4.25 size .52  tilt 23.4  spin .12
Mars    r 5.25 size .42  tilt 25.2  spin .12
Jupiter r 6.9  size 1.0  tilt 3.1   spin .29
Saturn  r 8.8  size .80  tilt 26.7  spin .27   ring inner 1.24, outer 2.27 (× size)
orbit speeds, inner to outer: .2, .15, .12, .095, .06, .045 rad/s
```

**The content module replaces the old wizard-voice content.** It exports typed data only, as the project convention requires: About facts and paragraphs, What I do areas with evidence, skill groups with "used for" notes, work entries, organisation entries and education entries. Rules:
- Every fact traces to the October 2026 CV, or to the owner's own records. *(Changed 2026-12-23, owner: see story 15.)*
- Numbers are digits.
- Gaussian is a work entry named "Gaussian" with the CV's bullets only. Product names like Gauss Meridian and ChironDB are not used.
- No case studies, no Weeknd, and no local time inside About. *(Changed 2026-12-23, owner: the Best Paper Award is now in Education.)*

**Entry shape.** Dates, company, role and bullets. The company always renders first, the role second.

**The principle** "The whole picture first: who it serves, why it exists, then how to build it." opens About.

### Module design (deep modules, small interfaces)

**Solar navigator.** A pure state machine owns navigation:
- States: `intro`, `home`, `flying`, `open`.
- It tracks the current planet index and the hovered or previewed index.
- Transitions: open(i), next, previous, close, skip intro.
- It reflects deep-link hash changes.
- The React page and the scene both read from it. Neither owns navigation rules.

**Solar scene.** One imperative three.js module behind a small handle:
- It mounts to an element and receives navigator state.
- It reports projected planet screen positions and radii, used by labels and hit-testing.
- It reports capability failure or context loss, so the page switches to the fallback.
- It disposes everything on unmount.

Internals stay hidden behind that handle:
- shader star field and nebula as additive points
- one shared sphere geometry
- textured standard materials
- Saturn's ring built as a ring geometry with radial UVs
- view offset for framing
- screen-space picking
- adaptive DPR
- IntersectionObserver and visibility pausing
- a GSAP timeline per transition (intro, open, close), each interruptible

**Framing.** The camera fits the system by size, not position. The outer rim must fit the frame's height between the top bar and the hint, and its width inside the side margins. Then the view is offset vertically to centre the system, and horizontally to the right of the name. On phones the system sits under the name.

**Labels.** Real buttons in a DOM layer over the canvas, positioned each frame from the scene's projections:
- They sit below each planet, with a larger offset for Saturn's ring.
- Overlapping labels are resolved by pushing the lower one down over two passes.
- They follow their targets with a smoothing lerp.
- They are transparent until hover or keyboard focus. The preview opens on pointer hover or on `:focus-visible` only, never on mouse-click focus. This fixes the stuck-preview bug.

**Panels.**
- Hover preview: a popover. It is the label expanding with its teaser.
- Desktop section: a non-modal side drawer that opens halfway through the flight, with Close, Previous and Next. Next and Previous name their targets.
- Phone section: a native dialog opened as a modal, from the bottom.
- The planet-name overlay rises on arrival and exits upward when moving between planets.

**Fallback.** One CSS solar system component serves no-WebGL, context-loss and low-capability phones:
- Planets orbit through transforms on one animation loop.
- The loop pauses off-screen or when the tab is hidden, and stays still under reduced motion.
- The same buttons, keys and panels are used.

**Intro.** One GSAP timeline in the scientific order above, about 5.5 s:
- It plays once per browser session, tracked in session storage.
- Any key or click skips it by jumping the timeline to its end.
- It is skipped entirely under reduced motion.
- It is also skipped on the light theme, since its glow and gas need a black sky. Those visitors get the short fade.

**Hero chrome.**
- Top bar: a live clock `HH:MM UTC+07:00` in tabular numerals, then GitHub, LinkedIn, Email, Résumé and the theme toggle.
- Name bottom-left, revealed line by line, with the role line under it.
- Hint pill bottom-centre.
- Caption line with the texture credit.

**Contact links.** They keep coming from the server action reading environment variables. A link whose variable is missing is hidden rather than falling back. The owner fixes `LINKEDIN_URL` and `RESUME_URL` in `.env` and Cloud Run, because `.env` is protected.

**Assets.** Six 2K Solar System Scope maps: Mercury, Venus atmosphere, Earth day map, Mars, Jupiter, Saturn, plus the Saturn ring alpha strip. They are served as static files and loaded with anisotropy up to 8. Each material keeps its flat colour until its map loads.

**Page below the scene.** It renders the same content module as one scrolling page in planet order, followed by contact. Each planet doubles as a jump link to its part of the page.

**Metadata.** Page title and description name the role and focus. The search description reads: "Backend engineer with almost 3 years in healthcare and pharma software: system architecture, software engineering and DevOps."

**Cleanup.** Remove Lenis, framer-motion and motion if nothing uses them after the rebuild, along with the old content files and components the new homepage replaces. CLAUDE.md describes Lenis and the old sections. It is a protected file, so propose its update to the owner instead of editing it.

### Delivery workflow (required skills)

Each phase below is one approved slice. Within a slice, the agent runs these skills in this order:

1. **`/ui-ux-pro-max`**, before building any UI. Query the focused concerns of the slice: keyboard focus and dialog, touch targets, reduced motion, label overflow, and three.js stack guidance. Apply only verified matches. Its priority table (accessibility, then touch, then performance) breaks ties.
2. **`/design-taste-frontend`**, as a review lens, not a restyle. Check the slice against its house rules for anti-template copy, equal edges, one entrance moment, hover micro-animations and no captions under visuals. The concept artifact's layout wins any conflict: the owner rejected an unrequested layout redesign.
3. **`/mattpocock-skills:tdd`**, for all behaviour. Red, green, refactor, one behaviour at a time, at the seams in Testing Decisions. Confirm each test fails for the right reason before implementing.
4. **`/make-interfaces-feel-better`**, a full-mode review of the slice's UI:
   - interruptible transitions
   - scale 0.96 on press
   - tabular numbers for the clock
   - `text-wrap: balance` on headings
   - exact transition properties, never `all`
   - hit areas of at least 44px on touch and 40px on desktop
   - concentric radii on the drawer and buttons

   Fix every HIGH and MEDIUM finding.
5. **`/simplify`**, right before every commit.
6. **`/code-review`**, at the end of each phase, against this spec: the Standards axis and the Spec axis. Resolve findings before asking the owner to approve the next phase.

**Phases**

| Phase | Covers |
|---|---|
| 1. Content | The content module from the CV; the six-section mapping; the scrolling page; metadata; contact-link hiding; the deep-link hash |
| 2. Scene engine and navigation | The solar navigator; the scene behind its handle with textures, framing and labels; the panels; keys; the fallback; the phone dialog; capability checks |
| 3. Motion and polish | The intro timeline; open and close timelines; name reveal; panel stagger; type floor, contrast and focus states; package and file cleanup |

Branching follows the project rule: direct commits to `main`, one phase at a time, each phase approved by the owner before the next.

## Testing Decisions

**What makes a good test here.** Only external behaviour a visitor can observe:
- what text appears
- which section opens
- where focus goes
- what a key does
- whether a preview is open

Never assert three.js internals, GSAP timelines, shader uniforms or component state.

**Test runner.** The repo has no test runner yet. Add Vitest with React Testing Library and jsdom as the first task of Phase 1, plus an `npm run test` script.

**Seam 1: the homepage (primary, the highest seam).** Render the homepage component in jsdom. jsdom has no WebGL, so the page takes the fallback path. That path shares the navigator, buttons, keys and panels with the 3D path, so one seam covers navigation for both. Drive it like a user:
- Six planet buttons render in Mercury-to-Saturn order with the right section names.
- Hovering or keyboard-focusing a label shows its teaser. A mouse click followed by closing leaves no preview open (regression test for the stuck-preview bug).
- Clicking a planet, or pressing 1 to 6, opens the matching section.
- Next and Previous walk the six in order and wrap. Esc closes and returns focus to the label.
- Work shows the company name before the role on every entry.
- About shows the five facts with "Almost 3 years" and "System architecture, software engineering, DevOps", and no local time.
- Skills shows six groups, each with a "Used for" line except Languages.
- Organisation and Education show their CV entries.
- No text from the dropped content appears: Weeknd, case studies, "Ventures", "Proof".
- A contact link whose value is missing is not rendered.
- A deep-link hash opens its section on load.
- On a phone-width viewport, a section opens in a dialog with an accessible name, and Esc closes it.
- Under reduced motion, no intro plays and the name is visible immediately.

**Seam 2: the solar navigator (only if needed).** If the homepage seam makes a transition hard to reach, test the navigator's transitions directly through its public interface: open, next, previous, close, skip, and hash sync. Prefer seam 1. Add this seam only when a behaviour cannot be driven through the page.

**The 3D scene.** It is not unit-tested. It is verified in a real browser at the end of Phase 2 and Phase 3:
- the six textured planets in order
- labels never overlapping
- the system framed large and centred
- flights in and out
- no console errors
- the frame rate holding near 60 with draw calls in the high teens

The concept artifact's interactions are the acceptance reference.

**Prior art.** There are no tests in the codebase yet. The concept artifact's interactions (open, next, Esc, mouse-close with no stuck preview, keyboard Tab preview) were verified in Chrome during design. The homepage tests should encode those same checks.

## Out of Scope

- Any change to the hero layout beyond the concept. The Golden Circle redesign (ring words, a "Start with why" button, a left text column) was tried and rejected.
- Case studies or a "Proof" section.
- Weeknd, and any content that traces to neither the October 2026 CV nor the owner's own records.
- City, country, availability, phone number, or reasons for leaving any role.
- Naming internal Gaussian products.
- Editing `.env`, `.env*`, `CLAUDE.md`, `.gunawan/**` or `.claude/settings.json`. These are protected; the owner makes those changes.
- A CMS or any backend for content.
- Planets beyond Saturn (Uranus, Neptune) and moons.
- A rendered intro video (a HyperFrames export for LinkedIn and Open Graph). It is a possible follow-up, not part of this build.

## Further Notes

- **Licence.** The Solar System Scope textures are CC BY 4.0. The credit line must stay on the page wherever the scene appears.
- **Experience.** The count runs continuously from the February 2024 internship. The site says "almost 3 years"; the CV still says "2+ years", and the owner may align the CV.
- **Voice.** Plain and factual. No spy, intelligence or wizard vocabulary.
- **Next 16.** The owner's uncommitted upgrade to Next 16 rewrites `tsconfig.json` and creates `AGENTS.md` on every dev run. Leave those changes to the owner.
- **Reference.** The concept artifact also records the reference research (2025–2026 award sites), the engine assessment and the failure cases. Consult it when a detail here is ambiguous.
