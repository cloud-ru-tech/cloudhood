import { useUnit } from 'effector-react';
import { FocusEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';

import { Button } from '@cloud-ru/ds-button';
import { FieldText } from '@cloud-ru/ds-fields';
import { CheckSVG } from '@cloud-ru/ds-icons/interface/system';

import { $selectedProfile, $selectedProfileIndex } from '#entities/request-profile/model';
import { setSelectedRequestProfileName } from '#features/selected-profile-update-name/model';
import { EditSVG } from '#shared/assets/svg';

import * as S from './styled';

export function ProfileNameField() {
  const [isEdited, setIsEdited] = useState<boolean>(false);
  const [profile, profileIndex, onChangeProfileName] = useUnit([
    $selectedProfile,
    $selectedProfileIndex,
    setSelectedRequestProfileName,
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const profileName = profile?.name !== undefined ? profile.name : `Profile ${profileIndex + 1}`;

  const [value, setValue] = useState(profileName);

  const toggleEdit = () => {
    setIsEdited(prev => !prev);

    if (isEdited) {
      onChangeProfileName(value);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      toggleEdit();
    }
  };

  const handleBlur = ({ relatedTarget }: FocusEvent) => {
    if (relatedTarget === buttonRef.current) {
      return;
    }

    toggleEdit();
  };

  useEffect(() => {
    if (isEdited) {
      inputRef.current?.focus();
    }
  }, [isEdited]);

  return (
    <S.Row>
      <S.TitleWrapper>
        {isEdited ? (
          <FieldText
            data-test-id='profile-name-input'
            size='l'
            inputMode='text'
            ref={inputRef}
            placeholder='Profile name'
            value={value}
            onChange={setValue}
            onKeyDown={onKeyDown}
            onBlur={handleBlur}
            showClearButton={false}
          />
        ) : (
          <S.Title data-test-id='profile-name-title' text={profileName} maxLines={1} />
        )}
      </S.TitleWrapper>

      <S.ButtonWrapper>
        <Button
          view='function'
          appearance='neutral'
          size='l'
          innerRef={buttonRef}
          onClick={toggleEdit}
          icon={isEdited ? <CheckSVG /> : <EditSVG />}
          data-test-id='profile-name-edit-button'
        />
      </S.ButtonWrapper>
    </S.Row>
  );
}
