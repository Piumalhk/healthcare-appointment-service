# Git collaboration workflow simulation

This repository was filled by a Git/GitHub workflow simulation with 12
participants (member01 to member12), using the already-completed MediBook
healthcare appointment project.

- `main` is the shared integration branch.
- Each `feature/memberNN-*` branch replays one feature area of the finished
  project as staged commits: one record commit (`.gitsim/memberNN.md`) and
  five feature commits.
- Every simulated commit carries the paragraph "Simulation: staged replay of
  existing project files ..." and the trailer `Simulation-Member: memberNN`.

The resulting history demonstrates branching, pushing, synchronisation and
merging. It is NOT the original development history of the project, and the
commit author of a simulated commit shows who ran that simulation step, not
who wrote the code.
