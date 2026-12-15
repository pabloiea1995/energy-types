import { expect } from "chai";
import { PowerCurve, DayCurve } from "../../energy/classes/powerCurve.class";

//Run the suite with TZ=America/New_York as well: before the fix a curve that
//starts on January 1st was classified only into December west of UTC.
const yearCurve = (year: number): DayCurve[] => {
  const days: DayCurve[] = [];
  for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
    const valuesList: Record<string, number> = {};
    for (let h = 1; h <= 24; h++) valuesList[h] = 1;
    days.push({ date: d.toISOString().slice(0, 10), valuesList } as DayCurve);
  }
  return days;
};

describe(`classifyByYearsAndMonths (TZ=${process.env.TZ || "local"})`, () => {
  it("keeps the twelve months of a calendar year", () => {
    const result = new PowerCurve(yearCurve(2025), false, "", false).classifyByYearsAndMonths();
    expect(Object.keys(result)).to.deep.equal(["2025"]);
    expect(Object.keys(result[2025]).map(Number)).to.deep.equal([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(result[2025][1].days.length).to.equal(31);
    expect(result[2025][1].days[0].date).to.equal("2025-01-01");
    expect(result[2025][2].days.length).to.equal(28);
    expect(result[2025][12].days[30].date).to.equal("2025-12-31");
  });

  it("splits a curve that spans two years and keeps empty months in between", () => {
    const days = [...yearCurve(2024).filter((d) => d.date >= "2024-11-15"), ...yearCurve(2025).filter((d) => d.date <= "2025-03-10")];
    const withGap = days.filter((d) => !d.date.startsWith("2025-02"));
    const result = new PowerCurve(withGap.reverse(), false, "", true).classifyByYearsAndMonths();
    expect(Object.keys(result[2024]).map(Number)).to.deep.equal([11, 12]);
    expect(Object.keys(result[2025]).map(Number)).to.deep.equal([1, 2, 3]);
    expect(result[2025][2].days.length).to.equal(0);
    expect(result[2025][3].days.map((d) => d.date)[0]).to.equal("2025-03-01");
    expect(result[2024][11].days.length).to.equal(16);
  });

  it("labels daily averages with the day of the date text", () => {
    const serie = new PowerCurve(yearCurve(2025).slice(0, 2), false, "", true).convertoToSerie();
    expect(serie.xDailyAverage).to.deep.equal(["01/01", "02/01"]);
  });
});
