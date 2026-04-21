import { describe, expect, it, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { InitialConditions, InitialConditionsInput, FrequencyAndPhaseInput, FrequencyAndPhase } from '@/models/InitialConditions'

import { useSimulationStore, DrawingState, defaultInitialConditionsInput } from '@/stores/simulation'

describe("simulation store", () => {

  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it("should have default state 'Initial', no active visualization id", () => {
    const store = useSimulationStore()
    expect(store.drawingState).toBe(DrawingState.Initial)
    expect(store.activeVisualization).to.be.null
    expect(store.isDrawing).to.be.false
    expect(store.conditionsInput).toEqual(defaultInitialConditionsInput)
    expect(store.conditions).to.be.null
    expect(store.timeSpeed).toEqual(1)
  })

  // start
  it("startDrawing: should update conditions and record active visualization id", async () => {
    const store = useSimulationStore()
    const conditionsInput = new InitialConditionsInput(
      new FrequencyAndPhaseInput("2", "4"),
      new FrequencyAndPhaseInput("3", "5")
    )
    await store.$patch({
      conditionsInput
    })
    await store.startDrawing()
    expect(store.drawingState).toBe(DrawingState.Started)
    expect(store.isDrawing).to.be.true
    expect(store.isFinished).to.be.false
    expect(store.activeVisualization).to.not.be.null
    expect(store.conditionsInput).toEqual(conditionsInput)
    expect(store.conditions).toEqual(new InitialConditions(
      new FrequencyAndPhase(2, 4),
      new FrequencyAndPhase(3, 5)
    ))
    expect(store.timeSpeed).toEqual(1)
  })

  // start -> pause
  it("pauseDrawing: should keep conditions, update state", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    expect(store.drawingState).toBe(DrawingState.Paused)
    expect(store.isDrawing).to.be.false
    expect(store.isFinished).to.be.false
    expect(store.activeVisualization).to.not.be.null
    expect(store.conditionsInput).toEqual(defaultInitialConditionsInput)
    expect(store.conditions).toEqual(defaultInitialConditionsInput.parse())
    expect(store.timeSpeed).toEqual(1)
  })

  // start -> pause -> resume
  it("resumeDrawing: should keep conditions, update state", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    store.resumeDrawing()
    expect(store.drawingState).toBe(DrawingState.Resumed)
    expect(store.isDrawing).to.be.true
    expect(store.isFinished).to.be.false
    expect(store.activeVisualization).to.not.be.null
    expect(store.conditionsInput).toEqual(defaultInitialConditionsInput)
    expect(store.conditions).toEqual(defaultInitialConditionsInput.parse())
    expect(store.timeSpeed).toEqual(1)
  })

  // start -> finish
  it("markDrawingAsFinished: reset active visualization id, updates state", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.markDrawingAsFinished()
    expect(store.drawingState).toBe(DrawingState.Finished)
    expect(store.isDrawing).to.be.false
    expect(store.isFinished).to.be.true
    expect(store.activeVisualization).to.be.null
    expect(store.conditionsInput).toEqual(defaultInitialConditionsInput)
    expect(store.conditions).toEqual(defaultInitialConditionsInput.parse())
    expect(store.timeSpeed).toEqual(1)
  })

  // start -> reset
  it("resetDrawing: reset active visualization id, updates state", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.resetDrawing()
    expect(store.drawingState).toBe(DrawingState.Initial)
    expect(store.isDrawing).to.be.false
    expect(store.isFinished).to.be.false
    expect(store.activeVisualization).to.be.null
    expect(store.conditionsInput).toEqual(defaultInitialConditionsInput)
    expect(store.conditions).toEqual(defaultInitialConditionsInput.parse())
    expect(store.timeSpeed).toEqual(1)
  })

  // start -> pause -> resume -> pause -> resume
  it("pause/resume cycle: state toggles between Paused and Resumed", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    store.resumeDrawing()
    store.pauseDrawing()
    expect(store.drawingState).toBe(DrawingState.Paused)
    store.resumeDrawing()
    expect(store.drawingState).toBe(DrawingState.Resumed)
    expect(store.isDrawing).to.be.true
  })

  // Re-entry: startDrawing while in Started replays the flow and refreshes activeVisualization
  it("startDrawing while Started: resets then re-enters Started with a new visualization id", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    const firstId = store.activeVisualization
    await store.startDrawing()
    expect(store.drawingState).toBe(DrawingState.Started)
    expect(store.activeVisualization).to.not.be.null
    expect(store.activeVisualization).to.not.equal(firstId)
  })

  it("startDrawing while Paused: resets then re-enters Started with a new visualization id", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    const firstId = store.activeVisualization
    store.pauseDrawing()
    await store.startDrawing()
    expect(store.drawingState).toBe(DrawingState.Started)
    expect(store.activeVisualization).to.not.be.null
    expect(store.activeVisualization).to.not.equal(firstId)
  })

  it("startDrawing after Finished: resets then re-enters Started with a new visualization id", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.markDrawingAsFinished()
    expect(store.activeVisualization).to.be.null
    await store.startDrawing()
    expect(store.drawingState).toBe(DrawingState.Started)
    expect(store.activeVisualization).to.not.be.null
  })

  // resetDrawing from each non-Initial state
  it("resetDrawing from Paused: clears activeVisualization and returns to Initial", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    store.resetDrawing()
    expect(store.drawingState).toBe(DrawingState.Initial)
    expect(store.activeVisualization).to.be.null
  })

  it("resetDrawing from Resumed: clears activeVisualization and returns to Initial", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    store.resumeDrawing()
    store.resetDrawing()
    expect(store.drawingState).toBe(DrawingState.Initial)
    expect(store.activeVisualization).to.be.null
  })

  it("resetDrawing from Finished: returns to Initial (already null activeVisualization)", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.markDrawingAsFinished()
    store.resetDrawing()
    expect(store.drawingState).toBe(DrawingState.Initial)
    expect(store.activeVisualization).to.be.null
  })

  // Invalid transitions — VALID_TRANSITIONS at src/stores/simulation.ts:72
  it("pauseDrawing twice in a row throws", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    expect(() => store.pauseDrawing()).toThrow(/Invalid drawing state transition/)
  })

  it("resumeDrawing twice in a row throws", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    store.resumeDrawing()
    expect(() => store.resumeDrawing()).toThrow(/Invalid drawing state transition/)
  })

  it("resumeDrawing after Finished throws", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.markDrawingAsFinished()
    expect(() => store.resumeDrawing()).toThrow(/Invalid drawing state transition/)
  })

  it("pauseDrawing after Finished throws", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.markDrawingAsFinished()
    expect(() => store.pauseDrawing()).toThrow(/Invalid drawing state transition/)
  })

  it("markDrawingAsFinished after Finished throws", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.markDrawingAsFinished()
    expect(() => store.markDrawingAsFinished()).toThrow(/Invalid drawing state transition/)
  })

  it("markDrawingAsFinished after Paused throws (Paused -> Finished is not in VALID_TRANSITIONS)", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    store.pauseDrawing()
    expect(() => store.markDrawingAsFinished()).toThrow(/Invalid drawing state transition/)
  })

  // conditionsInput watcher at src/stores/simulation.ts:34 — mutating a nested property resets drawing
  it("mutating conditionsInput while Started triggers resetDrawing", async () => {
    const store = useSimulationStore()
    await store.startDrawing()
    expect(store.drawingState).toBe(DrawingState.Started)
    // Mutate an existing property in place (readonly is a TS-only annotation).
    ;(store.conditionsInput.x as unknown as { frequency: string }).frequency = '20'
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(store.drawingState).toBe(DrawingState.Initial)
    expect(store.activeVisualization).to.be.null
  })

  // timeSpeed round-trip via $patch against the existing [0, timeSpeedMax=1] slider contract.
  // Note: PRD §6.1 "normal / x10 / x100" presets do not exist in the current store API; they
  // are intentionally not added here.
  it("timeSpeed: $patch updates the value and it is readable afterwards", () => {
    const store = useSimulationStore()
    expect(store.timeSpeed).toEqual(store.timeSpeedMax)
    store.$patch({ timeSpeed: 0.5 })
    expect(store.timeSpeed).toEqual(0.5)
    store.$patch({ timeSpeed: 0 })
    expect(store.timeSpeed).toEqual(0)
    store.$patch({ timeSpeed: store.timeSpeedMax })
    expect(store.timeSpeed).toEqual(1)
  })

  it("after startDrawing, store.conditions equals the parsed form of conditionsInput", async () => {
    const store = useSimulationStore()
    const conditionsInput = new InitialConditionsInput(
      new FrequencyAndPhaseInput("7", "𝝅/4"),
      new FrequencyAndPhaseInput("9", "3𝝅/2")
    )
    await store.$patch({ conditionsInput })
    await store.startDrawing()
    expect(store.conditions).toEqual(conditionsInput.parse())
  })
})