<script>
  import { DAYS_PER_FREEZE, FREEZES_PER_WEEK } from '../lib/logic.js'
</script>

<section class="how small muted">
  <h2>How it works</h2>
  <ul>
    <li><strong>🔥 Streak:</strong> the days in a row when the habit was done. A backup counts as done.</li>
    <li>
      <strong>Rest days:</strong> planned rest days, "Not today" and days when the habit is not planned do not break a
      streak. They are also not counted in the percentages.
    </li>
    <li><strong>Today:</strong> today does not break a streak while it is still open.</li>
    <li>
      <strong>🧊 Streak freezes:</strong> a habit earns one freeze for every {DAYS_PER_FREEZE} days done. You can save
      as many as you earn. A freeze covers one missed day, so the streak does not break. At most {FREEZES_PER_WEEK}
      freezes can be used in one week, from Monday to Sunday.
    </li>
    <li><strong>Percentages:</strong> the part of the planned days that were done. For a counter, a day below the max counts as a part, for example 3 of 5.</li>
    <li><strong>Several times a day:</strong> each time has its own Done. The day counts when all of its times are done.</li>
    <li><strong>Colours:</strong> on group rows, a darker colour means that more of the group was done that day.</li>
  </ul>
</section>

<style>
  .how {
    margin-top: 2rem;
    padding-top: 1rem;
    border-top: 1px solid var(--line);
  }

  h2 {
    font-size: 0.95rem;
    color: var(--text);
    margin-bottom: 0.4rem;
  }

  ul {
    margin: 0;
    padding-left: 1.1rem;
    display: grid;
    gap: 0.3rem;
  }

  strong {
    color: var(--text);
    font-weight: 600;
  }
</style>
