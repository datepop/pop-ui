import React, { useEffect, useRef } from 'react';

interface IBlockTextInputProps {
  /** 입력칸에 표시할 저장 값 */
  value: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  'aria-label'?: string;
  /** 공통 스타일과 다른 부분만 넘깁니다 */
  style?: React.CSSProperties;
  /** 입력값과 저장 값을 비교하기 전에 적용할 변환 (기본값: 값 그대로) */
  normalize?: (value: string) => string;
}

const inputBase: React.CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '0',
  border: 'none',
  outline: 'none',
  background: 'transparent',
};

/** 블록 요소 안에서 본문과 별개로 저장되는 한 줄 입력칸 */
export const BlockTextInput = ({
  value,
  onCommit,
  placeholder,
  'aria-label': ariaLabel,
  style,
  normalize = (text) => text,
}: IBlockTextInputProps) => {
  // <input>을 uncontrolled 모드 + ref로 관리합니다.
  // 이유: IME(한글) 입력 중 React 리렌더가 발생하면 커서 위치가 초기화되어
  // 사용자 입력이 깨지는 문제를 방지하기 위함입니다.
  const inputRef = useRef<HTMLInputElement>(null);
  const isComposing = useRef(false);

  // undo/redo 등 외부에서 값이 변경될 때 DOM 직접 업데이트 (setState 없음)
  useEffect(() => {
    const input = inputRef.current;
    if (input && !isComposing.current && normalize(input.value) !== normalize(value)) {
      input.value = value;
    }
  });

  return (
    <input
      ref={inputRef}
      type="text"
      aria-label={ariaLabel}
      defaultValue={value}
      onChange={(e) => {
        if (!isComposing.current) onCommit(e.target.value);
      }}
      onCompositionStart={() => {
        isComposing.current = true;
      }}
      onCompositionEnd={(e) => {
        isComposing.current = false;
        onCommit(e.currentTarget.value);
      }}
      onClick={(e) => e.stopPropagation()}
      placeholder={placeholder}
      style={{ ...inputBase, ...style }}
    />
  );
};
