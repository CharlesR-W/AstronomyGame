# Observer's briefing

You are an observer of this civilisation's sky.  You ride one of two
companion bodies that travel together; from it you watch everything else.

## What you inherit

- **One clock** of modest quality.  You schedule every observation by its
  reading.  Its ticks are {{tick}} apart; requests are rounded to the nearest tick.
- **A direction sense** that measures the angle to each object, counted
  from the direction of your companion.
- **An intensity sense** that gives one number per object.

## The log

Each observation is one whole-sky snapshot at one clock reading.  It adds one
row per object visible at that moment, in CSV with columns:

- `time`: the clock reading you asked for.
- `object`: a label.  Labels are persistent but carry no meaning or order.
- `bearing`: angle in radians, in (-pi, pi], measured from your companion.
  Your companion always has bearing 0.
- `intensity`: one number.
- Units: {{units}}.

Objects too faint at a given moment are absent from that snapshot.

## Rules of observing

- You may observe at clock readings from {{reading_min}} to {{reading_max}}.
- You have {{budget}} observations in all.  Each new clock reading costs one,
  however many objects it shows.
- Asking again for a reading you already observed is free and returns exactly
  the same rows.  Observations are deterministic: repeating an instant does
  not reduce its errors.
- Time runs forward: you cannot observe a reading earlier than the latest
  one you have already observed.
- A request that is out of range or exceeds your remaining budget is refused
  whole and costs nothing.

How often to observe, and over what span, is up to you.
