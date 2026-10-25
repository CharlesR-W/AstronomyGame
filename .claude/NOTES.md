# AstronomyGame notes

Project convention: every design doc in `docs/` is numbered in order of
writing.  Decisions supersede earlier docs only when a later doc says so.

Hidden-instance rule (if D4 hybrid is adopted): the concrete world instance
(configuration, parameters, intensity-law variant, reserved twist, clock
defects) lives in a sealed module and the user does not read it.  Agents
working here must not print it into the conversation either.

User style: double spaces after periods, hyphens not em dashes.
