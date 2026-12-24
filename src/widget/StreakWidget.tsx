import React from 'react';
import { FlexWidget, SvgWidget } from 'react-native-android-widget';
import type { WidgetData } from '../lib/widgetData';
import { widgetSvg } from './svg';

export function StreakWidget(d: WidgetData) {
  return (
    <FlexWidget style={{ height: 'match_parent', width: 'match_parent' }} clickAction="OPEN_APP">
      <SvgWidget svg={widgetSvg(d)} style={{ height: 'match_parent', width: 'match_parent' }} />
    </FlexWidget>
  );
}
