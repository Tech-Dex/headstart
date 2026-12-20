# headstart

Interactive drawing guides that a learner can rotate and follow step by step.

## Language

**Stage**:
The area of a guide where the learner rotates and views the form being drawn.
_Avoid_: canvas, viewer, scene

**Rail**:
The fixed-width column beside the Stage that holds a guide's controls in tabs.
_Avoid_: sidebar, panel

**Guide group**:
One of the fixed families of guides (forms, colour, face, body, beyond); each owns one pastel.

**Guide**:
One topic the learner studies on its own page (head, nose, perspective). Each Guide belongs to one Guide group.
_Avoid_: page, tutorial

**Lesson**:
An ordered run of Steps inside a Guide that builds one drawing.
_Avoid_: tutorial, tour, play

**Step**:
One stage of a Lesson, with its own caption and its own address.
_Avoid_: slide, frame

**Free view**:
A Guide with no Lesson running: the learner rotates the form and changes settings freely.
_Avoid_: sandbox, playground

**Learn path**:
The single beginner order of all Guides. Previous and next guide follow it.
_Avoid_: curriculum, roadmap

**Claim**:
A statement in a lesson that a drawn line is parallel to another line, or a number given in a caption. Every Claim must be true in the 3D form and drawn on the Stage. Only straight lines can be parallel. A curve (the brow ellipse, the centre line) is never called parallel; on the head the true parallels are the symmetry pairs (brow, eye, nose base, mouth, jaw corners, ear axis), each perpendicular to the middle plane.
_Avoid_: assertion, note

**Done report**:
The evidence an agent posts on a ticket before asking the user to accept it: check results, step screenshots, and a caption table.
_Avoid_: proof of work, summary
