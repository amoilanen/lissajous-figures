
import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { Mock } from 'vitest'
import { InitialConditionsInput, FrequencyAndPhaseInput } from '@/models/InitialConditions'

import { initVueMathjax, initVuetify } from '@/plugins'
import { VSelect, VSlider, VBtn } from 'vuetify/components';

import Controls from '@/components/Controls.vue'
import { useSimulationStore, defaultInitialConditionsInput, DrawingState } from '@/stores/simulation'

import { storeToRefs } from 'pinia'
import { createTestingPinia } from '@pinia/testing'
import { mount, VueWrapper } from '@vue/test-utils'

describe('Controls', () => {

  let wrapper: VueWrapper;

  beforeEach(() => {
    const pinia = createTestingPinia({
      createSpy: vi.fn
    })
    wrapper = mount(Controls, {
      global: {
        plugins: [pinia, initVueMathjax(), initVuetify()]
      }
    })
    const simulationStore = useSimulationStore();
    (simulationStore.startDrawing as Mock).mockReset()
  })

  it('renders the default values from the store', async () => {
    let phaseXInput = wrapper.find('.v-text-field[data-test=phaseX] input').element as HTMLInputElement
    expect(phaseXInput.value).toBe(defaultInitialConditionsInput.x.phase)
    let frequencyXInput = wrapper.find('.v-text-field[data-test=frequencyX] input').element as HTMLInputElement
    expect(frequencyXInput.value).toBe(defaultInitialConditionsInput.x.frequency)
    let phaseYInput = wrapper.find('.v-text-field[data-test=phaseY] input').element as HTMLInputElement
    expect(phaseYInput.value).toBe(defaultInitialConditionsInput.y.phase)
    let frequencyYInput = wrapper.find('.v-text-field[data-test=frequencyY] input').element as HTMLInputElement
    expect(frequencyYInput.value).toBe(defaultInitialConditionsInput.y.frequency)

    const simulationStore = useSimulationStore()
    expect(simulationStore.conditionsInput).toEqual(defaultInitialConditionsInput)
    expect(simulationStore.startDrawing).not.toHaveBeenCalled()
  })

  it('should be possible to select one of the predefined inputs', async () => {
    const selectWrapper = wrapper.findComponent(VSelect) // Also possible to use the CSS selector .v-select
    expect(selectWrapper.exists()).toBe(true)
    const select = selectWrapper.vm as VSelect

    const lastPredefinedInput = select.items[select.items.length - 1]
    expect(lastPredefinedInput).to.equal('5:6 𝝅 0')

    select.select({ value: lastPredefinedInput, title: lastPredefinedInput })

    await select.$nextTick()

    let phaseXInput = wrapper.find('.v-text-field[data-test=phaseX] input').element as HTMLInputElement
    expect(phaseXInput.value).toBe('𝝅')
    let frequencyXInput = wrapper.find('.v-text-field[data-test=frequencyX] input').element as HTMLInputElement
    expect(frequencyXInput.value).toBe('50')
    let phaseYInput = wrapper.find('.v-text-field[data-test=phaseY] input').element as HTMLInputElement
    expect(phaseYInput.value).toBe('0')
    let frequencyYInput = wrapper.find('.v-text-field[data-test=frequencyY] input').element as HTMLInputElement
    expect(frequencyYInput.value).toBe('60')

    const simulationStore = useSimulationStore()
    const { conditionsInput } = storeToRefs(simulationStore)
    expect(conditionsInput.value).toEqual(new InitialConditionsInput(
      new FrequencyAndPhaseInput('50', '𝝅'),
      new FrequencyAndPhaseInput('60', '0')
    ))
    expect(simulationStore.startDrawing).toHaveBeenCalledTimes(1)
  });

  it('Start and Pause are enabled when drawing is active', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Started })

    await wrapper.vm.$nextTick()

    const drawButton = wrapper.findComponent('.v-btn[data-test=draw]').findComponent(VBtn)
    expect(drawButton.vm.$props.disabled).toBe(false)
    expect(drawButton.text()).toBe('Draw')
    const pauseResumeButton = wrapper.findComponent('.v-btn[data-test=pauseOrResume]').findComponent(VBtn)
    expect(pauseResumeButton.vm.$props.disabled).toBe(false)
    expect(pauseResumeButton.text()).toBe('Pause')
  });

  it('Start is enabled, Pause disabled when drawing has finished', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Finished })

    await wrapper.vm.$nextTick()

    const drawButton = wrapper.findComponent('.v-btn[data-test=draw]').findComponent(VBtn)
    expect(drawButton.vm.$props.disabled).toBe(false)
    expect(drawButton.text()).toBe('Draw')
    const pauseResumeButton = wrapper.findComponent('.v-btn[data-test=pauseOrResume]').findComponent(VBtn)
    expect(pauseResumeButton.vm.$props.disabled).toBe(true)
    expect(pauseResumeButton.text()).toBe('Pause')
  });

  it('Start is enabled, Pause disabled when drawing has not yet been started', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Initial })

    await wrapper.vm.$nextTick()

    const drawButton = wrapper.findComponent('.v-btn[data-test=draw]').findComponent(VBtn)
    expect(drawButton.vm.$props.disabled).toBe(false)
    expect(drawButton.text()).toBe('Draw')
    const pauseResumeButton = wrapper.findComponent('.v-btn[data-test=pauseOrResume]').findComponent(VBtn)
    expect(pauseResumeButton.vm.$props.disabled).toBe(true)
    expect(pauseResumeButton.text()).toBe('Pause')
  });

  it('Start, Resume are enabled when drawing is paused', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Paused })

    await wrapper.vm.$nextTick()

    const drawButton = wrapper.findComponent('.v-btn[data-test=draw]').findComponent(VBtn)
    expect(drawButton.vm.$props.disabled).toBe(false)
    expect(drawButton.text()).toBe('Draw')
    const pauseResumeButton = wrapper.findComponent('.v-btn[data-test=pauseOrResume]').findComponent(VBtn)
    expect(pauseResumeButton.vm.$props.disabled).toBe(false)
    expect(pauseResumeButton.text()).toBe('Resume')
  });

  it('clicking pauseOrResume dispatches pauseDrawing when drawing is Started', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Started })

    await wrapper.vm.$nextTick()

    const pauseResumeButton = wrapper.find('.v-btn[data-test=pauseOrResume]')
    await pauseResumeButton.trigger('click')

    expect(simulationStore.pauseDrawing).toHaveBeenCalledTimes(1)
    expect(simulationStore.resumeDrawing).not.toHaveBeenCalled()
  });

  it('clicking pauseOrResume dispatches resumeDrawing when drawing is Paused', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Paused })

    await wrapper.vm.$nextTick()

    const pauseResumeButton = wrapper.find('.v-btn[data-test=pauseOrResume]')
    await pauseResumeButton.trigger('click')

    expect(simulationStore.resumeDrawing).toHaveBeenCalledTimes(1)
    expect(simulationStore.pauseDrawing).not.toHaveBeenCalled()
  });

  class InputFieldFixture {
    constructor(public fieldName: string, public stateAccessor: (input: InitialConditionsInput) => string) { }
  }

  [
    new InputFieldFixture('frequencyX', conditionsInput => conditionsInput.x.frequency),
    new InputFieldFixture('frequencyY', conditionsInput => conditionsInput.y.frequency),
    new InputFieldFixture('phaseX', conditionsInput => conditionsInput.x.phase),
    new InputFieldFixture('phaseY', conditionsInput => conditionsInput.y.phase)
  ].forEach(fixture => {
    it(`should disable Draw and Pause buttons, show error when ${fixture.fieldName} input is invalid`, async () => {
      let component = wrapper.findComponent(Controls).vm;

      let input = wrapper.find(`.v-text-field[data-test=${fixture.fieldName}] input`)
      input.setValue('abc')

      await wrapper.vm.$nextTick()
      await component.controlsForm?.validate();

      expect(component.state.areInputsValid).toBe(false);

      let inputMessages = wrapper.find(`.v-text-field[data-test=${fixture.fieldName}] .v-messages`)
      expect(inputMessages.text()).toEqual('Should be a number')

      const drawButton = wrapper.findComponent('.v-btn[data-test=draw]').findComponent(VBtn)
      expect(drawButton.vm.$props.disabled).toBe(true)
      expect(drawButton.text()).toBe('Draw')
      const pauseResumeButton = wrapper.findComponent('.v-btn[data-test=pauseOrResume]').findComponent(VBtn)
      expect(pauseResumeButton.vm.$props.disabled).toBe(true)
      expect(pauseResumeButton.text()).toBe('Pause')

      const simulationStore = useSimulationStore()
      const { conditionsInput } = storeToRefs(simulationStore)
      expect(fixture.stateAccessor(conditionsInput.value)).toEqual('abc')
    });
  })

  it('updating time speed updates speed in the store', async () => {
    const speedSliderWrapper = wrapper.findComponent(VSlider) // Also possible to use the CSS selector .v-select
    expect(speedSliderWrapper.exists()).toBe(true)

    // Setting to any value which is > 0 will not succeed because elements rendered with jsDom have zero width and height => sliderTrackWidth = 0
    const speedValue = 0

    const sliderTrack = speedSliderWrapper.find(".v-slider-track");
    const sliderTrackWidth = sliderTrack.element.clientWidth
    sliderTrack
      .trigger('mousedown', {
        offsetX: sliderTrackWidth * speedValue,
        offsetY: 0,
    });
    sliderTrack
    .trigger('mouseup', {
      offsetX: sliderTrackWidth * speedValue,
      offsetY: 0,
  });

    await speedSliderWrapper.vm.$nextTick()

    const simulationStore = useSimulationStore()
    const { timeSpeed } = storeToRefs(simulationStore)
    expect(timeSpeed.value).toEqual(speedValue)
  });

  it('should update the phase and frequency values in the state when inputs are updated', () => {
    let frequencyXInput = wrapper.find('.v-text-field[data-test=frequencyX] input')
    frequencyXInput.setValue(30)
    let phaseXInput = wrapper.find('.v-text-field[data-test=phaseX] input')
    phaseXInput.setValue('40𝝅')
    let frequencyYInput = wrapper.find('.v-text-field[data-test=frequencyY] input')
    frequencyYInput.setValue(50)
    let phaseYInput = wrapper.find('.v-text-field[data-test=phaseY] input')
    phaseYInput.setValue('60𝝅')

    const simulationStore = useSimulationStore()
    const { conditionsInput } = storeToRefs(simulationStore)
    expect(conditionsInput.value).toEqual(new InitialConditionsInput(
      new FrequencyAndPhaseInput('30', '40𝝅'),
      new FrequencyAndPhaseInput('50', '60𝝅')
    ))
  });
});