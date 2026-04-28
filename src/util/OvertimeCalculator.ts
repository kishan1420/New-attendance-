export class OvertimeCalculator {
  /**
   * Calculates overtime earnings based on hours, rate, and extra duty status.
   * Implemented as an async function to match the requested "suspend" behavior.
   * 
   * @param hours Number of overtime hours worked
   * @param ratePerHour Standard rate per hour for overtime
   * @param isExtraDuty Whether this is considered extra duty (holyday/off-day)
   * @param extraDutyMultiplier The multiplier to apply for extra duty (e.g., 2.0)
   * @returns The calculated total earning for the overtime period
   */
  async calculateEarnings(
    hours: number,
    ratePerHour: number,
    isExtraDuty: boolean,
    extraDutyMultiplier: number
  ): Promise<number> {
    if (hours <= 0) return 0;
    const multiplier = isExtraDuty ? extraDutyMultiplier : 1.0;
    const total = hours * ratePerHour * multiplier;
    
    // Return rounded to 2 decimal places for financial accuracy
    return Math.round(total * 100) / 100;
  }
}

export const overtimeCalculator = new OvertimeCalculator();
