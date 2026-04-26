document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-center-settings-form]');

  if (!form) {
    return;
  }

  const colorFieldNames = [
    'lightBg',
    'lightPanel',
    'lightPanelSoft',
    'lightText',
    'lightMuted',
    'lightLine',
    'lightPrimary',
    'lightPrimaryDark',
    'lightSidebar',
    'lightSidebarSoft',
    'lightSuccessBg',
    'lightSuccessText',
    'lightWarningBg',
    'lightWarningText',
    'lightErrorBg',
    'lightErrorText',
    'darkBg',
    'darkPanel',
    'darkPanelSoft',
    'darkText',
    'darkMuted',
    'darkLine',
    'darkPrimary',
    'darkPrimaryDark',
    'darkSidebar',
    'darkSidebarSoft',
    'darkSuccessBg',
    'darkSuccessText',
    'darkWarningBg',
    'darkWarningText',
    'darkErrorBg',
    'darkErrorText',
  ];
  const hexPattern = /^#[0-9A-F]{6}$/;
  const centerNameInput = document.querySelector('[data-preview-center-name-input]');
  const sidebarSubtitleInput = document.querySelector('[data-preview-sidebar-subtitle-input]');
  const loginBrandLabelInput = document.querySelector('[data-preview-login-brand-label-input]');
  const brandLogoInput = document.querySelector('[data-brand-logo-input]');
  const faviconInput = document.querySelector('[data-favicon-input]');
  const removeBrandLogoInput = document.querySelector('[data-remove-brand-logo-input]');
  const removeFaviconInput = document.querySelector('[data-remove-favicon-input]');
  const centerNameTargets = Array.from(document.querySelectorAll('[data-preview-center-name]'));
  const sidebarSubtitleTargets = Array.from(document.querySelectorAll('[data-preview-sidebar-subtitle]'));
  const loginBrandLabelTargets = Array.from(document.querySelectorAll('[data-preview-login-brand-label]'));
  const brandLogoTargets = Array.from(document.querySelectorAll('[data-preview-brand-logo]'));
  const faviconTargets = Array.from(document.querySelectorAll('[data-preview-favicon]'));
  const shellRoots = Array.from(document.querySelectorAll('[data-center-preview-shell]'));
  const loginRoots = Array.from(document.querySelectorAll('[data-center-preview-login]'));
  const colorTextInputs = Array.from(document.querySelectorAll('[data-color-text]'));
  const colorPickers = Array.from(document.querySelectorAll('[data-color-picker]'));
  const fallbackAssetUrl = String(form.dataset.fallbackBrandAssetUrl || '/img/navbar-logo.png');
  const currentBrandLogoUrl = String(form.dataset.currentBrandLogoUrl || fallbackAssetUrl);
  const currentFaviconUrl = String(form.dataset.currentFaviconUrl || fallbackAssetUrl);
  let brandLogoObjectUrl = null;
  let faviconObjectUrl = null;

  const revokeObjectUrl = (value) => {
    if (value) {
      window.URL.revokeObjectURL(value);
    }
  };

  const normalizeColor = (value, fallback) => {
    const normalizedValue = String(value || '').trim().toUpperCase();
    return hexPattern.test(normalizedValue) ? normalizedValue : fallback;
  };

  const collectValues = () => {
    const values = {
      centerName: centerNameInput ? centerNameInput.value.trim() : '',
      sidebarSubtitle: sidebarSubtitleInput ? sidebarSubtitleInput.value.trim() : '',
      loginBrandLabel: loginBrandLabelInput ? loginBrandLabelInput.value.trim() : '',
    };

    colorFieldNames.forEach((fieldName) => {
      const input = form.querySelector(`[name="${fieldName}"]`);
      values[fieldName] = normalizeColor(input ? input.value : '', '#000000');
    });

    return values;
  };

  const setPreviewThemeVariables = (root, themeKey, values) => {
    const prefix = themeKey === 'dark' ? 'dark' : 'light';

    root.style.setProperty('--bg', values[`${prefix}Bg`]);
    root.style.setProperty('--panel', values[`${prefix}Panel`]);
    root.style.setProperty('--panel-soft', values[`${prefix}PanelSoft`]);
    root.style.setProperty('--text', values[`${prefix}Text`]);
    root.style.setProperty('--muted', values[`${prefix}Muted`]);
    root.style.setProperty('--line', values[`${prefix}Line`]);
    root.style.setProperty('--primary', values[`${prefix}Primary`]);
    root.style.setProperty('--primary-dark', values[`${prefix}PrimaryDark`]);
    root.style.setProperty('--sidebar', values[`${prefix}Sidebar`]);
    root.style.setProperty('--sidebar-soft', values[`${prefix}SidebarSoft`]);
    root.style.setProperty('--success-bg', values[`${prefix}SuccessBg`]);
    root.style.setProperty('--success-text', values[`${prefix}SuccessText`]);
    root.style.setProperty('--warning-bg', values[`${prefix}WarningBg`]);
    root.style.setProperty('--warning-text', values[`${prefix}WarningText`]);
    root.style.setProperty('--error-bg', values[`${prefix}ErrorBg`]);
    root.style.setProperty('--error-text', values[`${prefix}ErrorText`]);
  };

  const syncPreviewText = () => {
    const values = collectValues();
    const nextCenterName = values.centerName || 'Nombre del centro';
    const nextSidebarSubtitle = values.sidebarSubtitle || 'Subtitulo';
    const nextLoginBrandLabel = values.loginBrandLabel || 'Marca login';

    centerNameTargets.forEach((target) => {
      target.textContent = nextCenterName;
    });

    sidebarSubtitleTargets.forEach((target) => {
      target.textContent = nextSidebarSubtitle;
    });

    loginBrandLabelTargets.forEach((target) => {
      target.textContent = nextLoginBrandLabel;
    });

    shellRoots.forEach((root) => {
      setPreviewThemeVariables(root, String(root.dataset.previewTheme || 'light'), values);
    });

    loginRoots.forEach((root) => {
      setPreviewThemeVariables(root, String(root.dataset.previewTheme || 'light'), values);
    });
  };

  const syncColorControls = (fieldName, nextValue) => {
    const normalized = normalizeColor(nextValue, '#000000');
    const textInput = form.querySelector(`[data-color-field="${fieldName}"]`);
    const pickerInput = form.querySelector(`[data-sync-target="${fieldName}"]`);

    if (textInput && textInput !== document.activeElement) {
      textInput.value = normalized;
    }

    if (pickerInput && pickerInput !== document.activeElement) {
      pickerInput.value = normalized;
    }

    syncPreviewText();
  };

  const resolveAssetUrl = ({ fileInput, removeInput, currentUrl, fallbackUrl, currentObjectUrl }) => {
    if (removeInput && removeInput.checked) {
      return fallbackUrl;
    }

    if (fileInput && fileInput.files && fileInput.files[0]) {
      return currentObjectUrl || fallbackUrl;
    }

    return currentUrl || fallbackUrl;
  };

  const syncAssetPreviews = () => {
    const brandLogoUrl = resolveAssetUrl({
      fileInput: brandLogoInput,
      removeInput: removeBrandLogoInput,
      currentUrl: currentBrandLogoUrl,
      fallbackUrl: fallbackAssetUrl,
      currentObjectUrl: brandLogoObjectUrl,
    });
    const faviconUrl = resolveAssetUrl({
      fileInput: faviconInput,
      removeInput: removeFaviconInput,
      currentUrl: currentFaviconUrl,
      fallbackUrl: fallbackAssetUrl,
      currentObjectUrl: faviconObjectUrl,
    });

    brandLogoTargets.forEach((target) => {
      target.src = brandLogoUrl;
    });

    faviconTargets.forEach((target) => {
      target.src = faviconUrl;
    });
  };

  colorPickers.forEach((picker) => {
    picker.addEventListener('input', () => {
      syncColorControls(String(picker.dataset.syncTarget || ''), picker.value);
    });
  });

  colorTextInputs.forEach((input) => {
    input.addEventListener('input', () => {
      syncColorControls(String(input.dataset.colorField || ''), input.value);
    });
    input.addEventListener('blur', () => {
      syncColorControls(String(input.dataset.colorField || ''), input.value);
    });
  });

  if (centerNameInput) {
    centerNameInput.addEventListener('input', syncPreviewText);
  }

  if (sidebarSubtitleInput) {
    sidebarSubtitleInput.addEventListener('input', syncPreviewText);
  }

  if (loginBrandLabelInput) {
    loginBrandLabelInput.addEventListener('input', syncPreviewText);
  }

  if (brandLogoInput) {
    brandLogoInput.addEventListener('change', () => {
      revokeObjectUrl(brandLogoObjectUrl);
      brandLogoObjectUrl = brandLogoInput.files && brandLogoInput.files[0] ? window.URL.createObjectURL(brandLogoInput.files[0]) : null;
      syncAssetPreviews();
    });
  }

  if (faviconInput) {
    faviconInput.addEventListener('change', () => {
      revokeObjectUrl(faviconObjectUrl);
      faviconObjectUrl = faviconInput.files && faviconInput.files[0] ? window.URL.createObjectURL(faviconInput.files[0]) : null;
      syncAssetPreviews();
    });
  }

  if (removeBrandLogoInput) {
    removeBrandLogoInput.addEventListener('change', syncAssetPreviews);
  }

  if (removeFaviconInput) {
    removeFaviconInput.addEventListener('change', syncAssetPreviews);
  }

  window.addEventListener('beforeunload', () => {
    revokeObjectUrl(brandLogoObjectUrl);
    revokeObjectUrl(faviconObjectUrl);
  });

  syncPreviewText();
  syncAssetPreviews();
});
