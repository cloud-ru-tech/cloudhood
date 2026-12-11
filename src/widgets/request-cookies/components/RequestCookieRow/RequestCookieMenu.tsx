import { useUnit } from 'effector-react';
import { useState } from 'react';

import { Button } from '@cloud-ru/ds-button';
import { CopySVG, CrossSVG, KebabSVG } from '@cloud-ru/ds-icons/interface/system';

import { $isPaused } from '#entities/is-paused/model';
import { RequestCookie } from '#entities/request-profile/types';
import { selectedProfileRequestCookieCleared } from '#features/selected-profile-request-cookies/clear/model';
import { selectedProfileRequestCookieCopied } from '#features/selected-profile-request-cookies/copy/model';
import { selectedProfileRequestCookieDuplicated } from '#features/selected-profile-request-cookies/duplicate/model';
import { DuplicateSVG } from '#shared/assets/svg';

import * as S from './styled';

export function RequestCookieMenu({ id, name, value }: RequestCookie) {
  const [handleDuplicate, handleRequestCookieCopy, handleClear, isPaused] = useUnit([
    selectedProfileRequestCookieDuplicated,
    selectedProfileRequestCookieCopied,
    selectedProfileRequestCookieCleared,
    $isPaused,
  ]);

  const [isOpen, setIsOpen] = useState(false);

  const handleCopy = () => {
    handleRequestCookieCopy({ name, value });
    setIsOpen(false);
  };

  return (
    <S.StyledDroplist
      data-test-id='request-cookie-menu'
      open={isOpen}
      onOpenChange={setIsOpen}
      placement='bottom-end'
      size='m'
      items={[
        {
          id: 'duplicate-value',
          'data-test-id': 'request-cookie-menu-duplicate-value',
          content: { 'data-test-id': 'request-cookie-menu-duplicate-value-label', label: 'Duplicate' },
          beforeContent: <DuplicateSVG />,
          onClick: () => handleDuplicate(id),
        },
        {
          id: 'copy-value',
          'data-test-id': 'request-cookie-menu-copy-value',
          content: { 'data-test-id': 'request-cookie-menu-copy-value-label', label: 'Copy' },
          beforeContent: <CopySVG />,
          onClick: handleCopy,
        },
        {
          id: 'clear-value',
          'data-test-id': 'request-cookie-menu-clear-value',
          content: { 'data-test-id': 'request-cookie-menu-clear-value-label', label: 'Clear Value' },
          beforeContent: <CrossSVG />,
          onClick: () => handleClear(id),
        },
      ]}
    >
      <Button
        view='function'
        appearance='neutral'
        size='m'
        data-test-id='request-cookie-menu-button'
        icon={<KebabSVG />}
        disabled={isPaused}
      />
    </S.StyledDroplist>
  );
}
