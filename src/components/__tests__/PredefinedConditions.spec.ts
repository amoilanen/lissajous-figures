import { describe, expect, it, vi, beforeEach } from 'vitest'
import { InitialConditionsInput, FrequencyAndPhaseInput } from '@/models/InitialConditions'

import { initVueMathjax, initVuetify } from '@/plugins'
import { VSelect } from 'vuetify/components'

import PredefinedConditions from '@/components/PredefinedConditions.vue'

import { createTestingPinia } from '@pinia/testing'
import { mount, VueWrapper } from '@vue/test-utils'

describe('PredefinedConditions', () => {

  let wrapper: VueWrapper

  beforeEach(() => {
    const pinia = createTestingPinia({
      createSpy: vi.fn
    })
    wrapper = mount(PredefinedConditions, {
      global: {
        plugins: [pinia, initVueMathjax(), initVuetify()]
      }
    })
  })

  it('renders 40 entries in the v-select (8 ratios × 5 phases)', () => {
    const selectWrapper = wrapper.findComponent(VSelect)
    expect(selectWrapper.exists()).toBe(true)
    const select = selectWrapper.vm as VSelect
    expect(select.items.length).toBe(40)
  })

  it('emits conditions-selected with the parsed InitialConditionsInput when an entry is selected', async () => {
    const selectWrapper = wrapper.findComponent(VSelect)
    const select = selectWrapper.vm as VSelect

    const lastPredefinedInput = select.items[select.items.length - 1]
    expect(lastPredefinedInput).toBe('5:6 𝝅 0')

    select.select({ value: lastPredefinedInput, title: lastPredefinedInput })
    await select.$nextTick()

    const emitted = wrapper.emitted('conditions-selected')
    expect(emitted).toBeTruthy()
    expect(emitted!.length).toBe(1)
    expect(emitted![0][0]).toEqual(new InitialConditionsInput(
      new FrequencyAndPhaseInput('50', '𝝅'),
      new FrequencyAndPhaseInput('60', '0')
    ))
  })

  it('parseInputs applies the ×10 ratio scaling', async () => {
    const selectWrapper = wrapper.findComponent(VSelect)
    const select = selectWrapper.vm as VSelect

    const firstPredefinedInput = select.items[0]
    expect(firstPredefinedInput).toBe('1:1 0 0')

    select.select({ value: firstPredefinedInput, title: firstPredefinedInput })
    await select.$nextTick()

    const emitted = wrapper.emitted('conditions-selected')
    expect(emitted).toBeTruthy()
    const payload = emitted![0][0] as InitialConditionsInput
    expect(payload.x.frequency).toBe('10')
    expect(payload.y.frequency).toBe('10')
    expect(payload).toEqual(new InitialConditionsInput(
      new FrequencyAndPhaseInput('10', '0'),
      new FrequencyAndPhaseInput('10', '0')
    ))
  })
})
