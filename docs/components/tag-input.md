---
title: TagInput
---

# TagInput

Preview for Vue Web and NativeScript on iOS and Android.

<ComponentPreview component="tag-input" :height="660" />

```vue
<MTagInput v-model="tags" label="Photo tags" :maxTags="8" />
```

Enter or a comma commits a tag. Paste a comma- or newline-separated list to add several at once. Whitespace is trimmed and duplicates are compared without case. Tags beyond `maxTags` stay in the editor. Each chip has a remove action. On Web, Backspace in an empty field removes the last tag. Translate the actions with `addLabel` and `removeLabel`.

A new tag pops in where it lands; a removed one shrinks away while the others close the gap, and the model changes at once. Typing a tag that is already there clears the editor and shakes the existing tag, so it is clear why nothing was added. When `maxTags` is reached, all tags shake together and the extra text stays in the editor. The editor itself holds focus and never moves. Reduced motion keeps the results and drops the movement.

<<< @/../examples/catalog/shared/demos/TagInputDemo.vue

## Desktop

On the desktop a comma or Return confirms a tag and Backspace in the empty field removes the last one, as on the Web. Tags come and go without motion; see [Desktop components](../guide/desktop-components#mtaginput).
