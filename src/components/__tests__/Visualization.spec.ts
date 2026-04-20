import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import type { Mock } from 'vitest'

import { initVueMathjax, initVuetify } from '@/plugins'

import { useSimulationStore, DrawingState, defaultInitialConditionsInput } from '@/stores/simulation'
import { FrequencyAndPhase, InitialConditions } from '@/models/InitialConditions'

import { createTestingPinia } from '@pinia/testing'
import { mount, VueWrapper } from '@vue/test-utils'
import Visualization from '@/components/Visualization.vue';
import DrawingCanvas from '../DrawingCanvas.vue'

type ResizeObserverCallback = (entries: Array<{ contentRect: { width: number; height: number } }>) => void

describe('Visualization', () => {

  let wrapper: VueWrapper;
  let mockDrawingCanvas: MockDrawingCanvas;
  let resizeCallbacks: Array<ResizeObserverCallback>;
  let originalResizeObserver: typeof ResizeObserver | undefined;

  class MockDrawingCanvas {
    operations: Array<string>
    template: string
    methods: {
      clear: () => void,
      drawBodyPosition: (x: number, y: number, color: string, size: number) => void,
      hideBob: () => void,
      downloadImage: (title: string) => void
    }
    constructor() {
        this.operations = [];
        this.template = '<div />';
        const self = this;
        this.methods = {
          clear() {
            self.operations.push('clear');
          },
          drawBodyPosition(x: number, y: number, color: string = 'black', size: number = 2) {
            self.operations.push(`drawBodyPosition(${x}, ${y}, ${color}, ${size})`);
          },
          hideBob() {
            self.operations.push('hideBob');
          },
          downloadImage(title: string) {
            self.operations.push(`downloadImage(${title})`);
          }
        }
    }
  }

  beforeEach(() => {
    resizeCallbacks = []
    originalResizeObserver = globalThis.ResizeObserver
    globalThis.ResizeObserver = class MockResizeObserver {
      callback: ResizeObserverCallback
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
        resizeCallbacks.push(callback)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver

    const pinia = createTestingPinia({
      createSpy: vi.fn
    })
    mockDrawingCanvas = new MockDrawingCanvas();
    wrapper = mount(Visualization, {
      global: {
        stubs: {
          DrawingCanvas: mockDrawingCanvas
        },
        plugins: [pinia, initVueMathjax(), initVuetify()]
      }
    })
    const simulationStore = useSimulationStore();
    (simulationStore.startDrawing as Mock).mockReset()
  })

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver as typeof ResizeObserver
  })

  it('renders the canvas with a square default size', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Started })
    await wrapper.vm.$nextTick()

    let canvas = wrapper.find('[data-test=canvas]');
    expect(canvas.exists()).toBe(true);
    const width = canvas.attributes()['width']
    const height = canvas.attributes()['height']
    expect(width).toBeDefined()
    expect(width).toBe(height);
  })

  it('updates canvas size to a clamped square when the container resizes', async () => {
    const canvas = wrapper.find('[data-test=canvas]')
    expect(resizeCallbacks.length).toBe(1)

    resizeCallbacks[0]([{ contentRect: { width: 400, height: 800 } }])
    await wrapper.vm.$nextTick()
    expect(canvas.attributes()['width']).toBe('400')
    expect(canvas.attributes()['height']).toBe('400')

    resizeCallbacks[0]([{ contentRect: { width: 1200, height: 1000 } }])
    await wrapper.vm.$nextTick()
    expect(canvas.attributes()['width']).toBe('600')
    expect(canvas.attributes()['height']).toBe('600')

    resizeCallbacks[0]([{ contentRect: { width: 375, height: 667 } }])
    await wrapper.vm.$nextTick()
    expect(canvas.attributes()['width']).toBe('375')
    expect(canvas.attributes()['height']).toBe('375')
  })

  it('does not render the download button when drawing is not finished', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Started })
    await wrapper.vm.$nextTick()

    let downloadButton = wrapper.find('.v-btn[data-test=downloadButton]');
    expect(downloadButton.exists()).toBe(false);
  });

  it('renders the download button when drawing is not finished', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Finished })
    await wrapper.vm.$nextTick()

    let downloadButton = wrapper.find('.v-btn[data-test=downloadButton]');
    expect(downloadButton.exists()).toBe(true);
  });

  it('clicking the download button calls downloadImage with the formatted title', async () => {
    const simulationStore = useSimulationStore()
    simulationStore.$patch({ drawingState: DrawingState.Finished })
    await wrapper.vm.$nextTick()

    mockDrawingCanvas.operations = []

    const downloadButton = wrapper.find('.v-btn[data-test=downloadButton]')
    expect(downloadButton.exists()).toBe(true)
    await downloadButton.trigger('click')

    const { x, y } = defaultInitialConditionsInput
    const expectedTitle = `lissajous-curve-${x.phase}-${y.phase}-${x.frequency}-${y.frequency}.png`
    expect(mockDrawingCanvas.operations).toContain(`downloadImage(${expectedTitle})`)
  });

  it('calls methods on the canvas after drawing has started', () => {
    const visualizationComponent = wrapper.findComponent(Visualization).vm
    visualizationComponent.setTimeticksInTimeunit(1)

    mockDrawingCanvas.operations = [];
    const simulationStore = useSimulationStore()
    simulationStore.$patch({
        drawingState: DrawingState.Finished
    })
    simulationStore.$patch({
        drawingState: DrawingState.Started,
        conditions: new InitialConditions(
          new FrequencyAndPhase(1, 1),
          new FrequencyAndPhase(1, 1)
        )
    })
    expect(mockDrawingCanvas.operations).toEqual([]); //TODO: Wait for the component to fully render
  });
});