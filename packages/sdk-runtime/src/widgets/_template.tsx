/**
 * Template for new checkout SDK widgets.
 * Copy to `widgets/<definition-key>.tsx`, rename mount function, register in `registry.ts`.
 */
import { Box, Text } from "@tiendanube/nube-sdk-jsx";
import type { NubeSDK } from "@tiendanube/nube-sdk-types";
import {
  px,
  resolveElementStyle,
  resolveTheme,
  sdkEntranceStyle,
  type SdkBlock,
} from "../types";

const DEFAULT_SLOT = "before_main_content";

export function mountMyWidget(nube: NubeSDK, block: SdkBlock) {
  const slot = (block.anchor ?? DEFAULT_SLOT) as typeof DEFAULT_SLOT;
  const th = resolveTheme(block.theme);
  const el = block.element_styles;

  const view = () => (
    <Box
      direction="col"
      gap="10px"
      style={{
        ...resolveElementStyle("container", el, {
          backgroundColor: th.bg,
          color: th.text,
          border: `1px solid ${th.border}`,
          borderRadius: px(th.radius),
          padding: px(th.space),
        }, th),
        ...sdkEntranceStyle(th.animation),
      }}
    >
      <Text style={resolveElementStyle("title", el, { color: th.text }, th)}>
        Widget title
      </Text>
    </Box>
  );

  nube.render(slot, view());
}
