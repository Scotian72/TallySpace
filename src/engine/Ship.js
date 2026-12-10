// A ship: hull and compartments, fuel, location, voyage, contract, modules.
// `integrity` always mirrors the hull compartment.
export const OPERATION_MODES = {
  LOW: { fuelMultiplier: 0.7, fatigueMultiplier: 0.7, speedMultiplier: 0.85, riskMultiplier: 0.8, payoutMultiplier: 0.95 },
  NORMAL: { fuelMultiplier: 1, fatigueMultiplier: 1, speedMultiplier: 1, riskMultiplier: 1, payoutMultiplier: 1 },
  HIGH: { fuelMultiplier: 1.5, fatigueMultiplier: 1.6, speedMultiplier: 1.2, riskMultiplier: 1.25, payoutMultiplier: 1.1 }
};

export default class Ship {
  constructor({ name, fuel = 100, integrity = 100, dailyFuelConsumption = 4, fuelCapacity = fuel, location = 'new-canaan' }) {
    this.name = name;
    this.fuel = fuel;
    this.fuelCapacity = fuelCapacity;
    this.integrity = integrity;
    this.dailyFuelConsumption = dailyFuelConsumption;
    this.captain = null;
    this.operationMode = 'NORMAL';
    this.location = location;
    this.activeContract = null;
    this.travelPlan = null;
    this.compartments = { engines: 88, lifeSupport: 92, sensors: 90, hull: this.integrity };
    this.quirks = [];
    this.modules = [];
    this.utilitySlots = 3;
    this.cargoCapacity = 100;
    this.historyLog = [];
    this.totalMissionsCompleted = 0;
    this.totalDamageTaken = 0;
    this.repairsPerformed = 0;
    this.jumps = 0;
  }

  assignCaptain(crewMember) { this.captain = crewMember; }

  setOperationMode(mode) {
    if (!OPERATION_MODES[mode]) return false;
    this.operationMode = mode;
    return true;
  }

  getOperationModeModifiers() {
    return OPERATION_MODES[this.operationMode] ?? OPERATION_MODES.NORMAL;
  }

  getReadiness() {
    if (this.travelPlan) return 'IN TRANSIT';
    if (!this.captain) return 'NO CAPTAIN';
    if ((this.crewCount ?? 0) < (this.minCrew ?? 1)) return 'LOW CREW';
    if (this.fuel <= 0) return 'NO FUEL';
    if (this.integrity < 20) return 'GROUNDED';
    if (this.integrity < 35) return 'DAMAGED';
    return 'READY';
  }

  refuel(amount, capacity = this.fuelCapacity) {
    const nextFuel = Math.min(capacity, this.fuel + Math.max(0, Math.round(amount)));
    const added = nextFuel - this.fuel;
    this.fuel = nextFuel;
    return added;
  }

  applyDamage(points) {
    const loss = Math.min(this.integrity, Math.max(0, Math.round(points)));
    this.integrity -= loss;
    this.totalDamageTaken += loss;
    this.compartments.hull = this.integrity;
    return loss;
  }

  applyCompartmentDamage(compartment, points) {
    if (typeof this.compartments[compartment] !== 'number') return 0;
    const loss = Math.min(this.compartments[compartment], Math.max(0, Math.round(points)));
    this.compartments[compartment] -= loss;
    if (compartment === 'hull') this.integrity = this.compartments.hull;
    this.totalDamageTaken += loss;
    return loss;
  }

  // Repairs the listed compartments (default: all), most damaged first.
  repairCompartments(points, keys = Object.keys(this.compartments)) {
    let remaining = Math.max(0, Math.round(points));
    let repaired = 0;
    keys
      .filter((key) => typeof this.compartments[key] === 'number')
      .sort((a, b) => this.compartments[a] - this.compartments[b])
      .forEach((key) => {
        if (remaining <= 0) return;
        const used = Math.min(remaining, 100 - this.compartments[key]);
        this.compartments[key] += used;
        repaired += used;
        remaining -= used;
      });
    if (typeof this.compartments.hull === 'number') this.integrity = this.compartments.hull;
    return repaired;
  }
}
