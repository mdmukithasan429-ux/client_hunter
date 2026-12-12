/// <reference types="nativewind/types" />

export {};

declare module '*.css';

// NativeWind (via react-native-css-interop) adds a `className` prop to React
// Native components at runtime. In this npm-workspaces repo the css-interop
// type augmentation binds to its nested react-native copy instead of the
// hoisted one the app imports, so mirror the augmentation locally.
declare module 'react-native' {
  interface ViewProps {
    className?: string;
    cssInterop?: boolean;
  }
  interface TextProps {
    className?: string;
    cssInterop?: boolean;
  }
  interface TextInputProps {
    className?: string;
    placeholderClassName?: string;
    cssInterop?: boolean;
  }
  interface ScrollViewProps {
    className?: string;
    contentContainerClassName?: string;
    indicatorClassName?: string;
    cssInterop?: boolean;
  }
  interface TouchableOpacityProps {
    className?: string;
    cssInterop?: boolean;
  }
  interface PressableProps {
    className?: string;
    cssInterop?: boolean;
  }
  interface ImagePropsBase {
    className?: string;
    cssInterop?: boolean;
  }
}
