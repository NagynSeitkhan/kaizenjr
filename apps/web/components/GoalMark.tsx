import type { How } from "@/lib/goals";

const HEART = "M12 21C4 15 2 11 2 7.500C2 4.500 4.300 2.500 7 2.500C9.200 2.500 11 3.700 12 5.600C13 3.700 14.800 2.500 17 2.500C19.700 2.500 22 4.500 22 7.500C22 11 20 15 12 21Z";
const HALF = "M12 21C4 15 2 11 2 7.500C2 4.500 4.300 2.500 7 2.500C9.200 2.500 11 3.700 12 5.600Z";

// Full, half and empty hearts, and a star for a goal that's done.
export function GoalMark({ how }: { how: How | null }) {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      {how === "done" ? (
        <path className="star" d="M12 1.500L15.200 8.300L22.500 9.200L17.100 14.300L18.500 21.700L12 18.100L5.500 21.700L6.900 14.300L1.500 9.200L8.800 8.300Z" />
      ) : how ? (
        <>
          {how !== "stuck" && <path className="full" d={how === "great" ? HEART : HALF} />}
          <path className="edge" d={HEART} />
        </>
      ) : (
        <circle className="none" cx="12" cy="12" r="3" />
      )}
    </svg>
  );
}
