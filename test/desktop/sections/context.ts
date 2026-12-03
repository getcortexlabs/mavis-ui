import type assert from 'node:assert/strict'
import type { NativeNode } from '../../../packages/desktop/src/index'
import type { MacHost } from '../../../packages/desktop/src/macos'
import type { WindowsHost } from '../../../packages/desktop/src/windows'

/** What a family needs to check its part of the gallery on real AppKit views. */
export interface AppKitContext {
  /** The Objective-C globals: `api.NSColor`, `api.NSEvent`. */
  api: any
  assert: typeof assert
  host: MacHost
  find(id: string): NativeNode
  /** The node whose accessibility label is this. */
  labelled(label: string): NativeNode
  frame(node: NativeNode): { x: number; y: number; width: number; height: number }
  textOf(node: NativeNode): string
  fontOf(node: NativeNode): any
  /** Waits for Vue, the layout and the run loop. */
  settle(): Promise<void>
  delay(milliseconds: number): Promise<void>
  /** Records a group of assertions that held. */
  pass(name: string): void
  /**
   * Sends a left mouse event at a point of a node, in its coordinates, to the view under it, as
   * NSWindow would; the window is scrolled to the node first. Returns the frame of the node in
   * the window at that moment.
   */
  mouse(
    node: NativeNode,
    type: 'down' | 'dragged' | 'up',
    at: { x: number; y: number },
  ): { x: number; y: number; width: number; height: number }
}

/** The same for real XAML elements, on a Windows machine or against the model in `winrt.ts`. */
export interface XamlContext {
  Windows: any
  Xaml: any
  assert: typeof assert
  host: WindowsHost
  find(id: string): NativeNode
  labelled(label: string): NativeNode
  /** The text of the label inside a pressable. */
  caption(node: NativeNode): string
  /** Invokes a pressable the way assistive technology does. */
  click(node: NativeNode): Promise<void>
  settle(): Promise<void>
  delay(milliseconds: number): Promise<void>
  /** Runs a group of assertions; a failure is recorded and the next group still runs. */
  check(name: string, body: () => unknown): Promise<void>
}
