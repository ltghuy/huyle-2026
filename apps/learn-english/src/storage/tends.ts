import type { Tend } from "@/learning/types";
import { notifyChanged } from "./broadcast";
import { getDb } from "./db";

export async function getAllTends(): Promise<Tend[]> {
  return (await getDb()).getAll("tends");
}

/** Friends' plants tended on `date`, from any device. */
export async function getTendsOn(date: string): Promise<Tend[]> {
  return (await getDb()).getAllFromIndex("tends", "date", { lower: date, upper: date });
}

/** Records a tending. Its id is per friend and date, so saving it twice keeps one charge. */
export async function putTend(tend: Tend): Promise<void> {
  await (await getDb()).put("tends", tend);
  notifyChanged(["tends"]);
}
