import { useUnit } from 'effector-react';
import { useState } from 'react';

import { Button } from '@cloud-ru/ds-button';
import { CopySVG, CrossSVG, KebabSVG } from '@cloud-ru/ds-icons/interface/system';

import { $isPaused } from '#entities/is-paused/model';
import { RequestHeader } from '#entities/request-profile/types';
import { selectedProfileRequestHeaderCleared } from '#features/selected-profile-request-headers/clear/model';
import { selectedProfileRequestHeaderCopied } from '#features/selected-profile-request-headers/copy/model';
import { selectedProfileRequestHeaderDuplicated } from '#features/selected-profile-request-headers/duplicate/model';
import { DuplicateSVG } from '#shared/assets/svg';

import * as S from './styled';

export function RequestHeaderMenu({ id, name, value }: RequestHeader) {
  const [handleDuplicate, handleRequestHeaderCopy, handleClear, isPaused] = useUnit([
    selectedProfileRequestHeaderDuplicated,
    selectedProfileRequestHeaderCopied,
    selectedProfileRequestHeaderCleared,
    $isPaused,
  ]);

  const [isOpen, setIsOpen] = useState(false);

  const handleCopy = () => {
    handleRequestHeaderCopy({ name, value });
    setIsOpen(false);
  };

  return (
    <S.StyledDroplist
      data-test-id='request-header-menu'
      open={isOpen}
      onOpenChange={setIsOpen}
      placement='bottom-end'
      size='m'
      items={[
        {
          id: 'duplicate-value',
          'data-test-id': 'request-header-menu-duplicate-value',
          content: { 'data-test-id': 'request-header-menu-duplicate-value-label', label: 'Duplicate' },
          beforeContent: <DuplicateSVG />,
          onClick: () => handleDuplicate(id),
        },
        {
          id: 'copy-value',
          'data-test-id': 'request-header-menu-copy-value',
          content: { 'data-test-id': 'request-header-menu-copy-value-label', label: 'Copy' },
          beforeContent: <CopySVG />,
          onClick: handleCopy,
        },
        {
          id: 'clear-value',
          'data-test-id': 'request-header-menu-clear-value',
          content: { 'data-test-id': 'request-header-menu-clear-value-label', label: 'Clear Value' },
          beforeContent: <CrossSVG />,
          onClick: () => handleClear(id),
        },
      ]}
    >
      <Button
        view='function'
        appearance='neutral'
        size='m'
        data-test-id='request-header-menu-button'
        icon={<KebabSVG />}
        disabled={isPaused}
      />
    </S.StyledDroplist>
  );
}
