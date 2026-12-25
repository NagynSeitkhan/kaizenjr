import { GOALS, readBoard } from "@/lib/goals";
import { getSave } from "@/lib/saves";

export const getBoard = () => getSave(GOALS, readBoard);
