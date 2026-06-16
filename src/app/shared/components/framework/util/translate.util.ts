import { Injectable } from '@angular/core';
import { AppUtil } from '@clarus-frontend-shared/util';
import { TranslateService } from '@ngx-translate/core';
import { cloneDeep, uniq } from 'lodash-es';
import { IcueService } from '../services/icue.service';

@Injectable({ providedIn: 'root' })
export class TranslateUtil {
  constructor(private translate: TranslateService, private appUtil: AppUtil, private translateService: IcueService) {}

  public async translateItems<T>(sourceList: T[], clonedList: T[], attrs: string[]) {
    const _items: T[] = cloneDeep(sourceList);

    const { langAttrs, baseKeys } = this.pickOnlyLangAttrs(attrs);
    const currentLang = this.translate.currentLang;

    const currentLangAttrs = langAttrs.filter((attr:string) => attr.startsWith('lang') && attr.endsWith(`_${currentLang}`));

    const modifiedItems: T[] = this.appUtil.differenceList(_items, clonedList, currentLangAttrs, 'ALL');

    if (!modifiedItems?.length) {
      this.appUtil.showMsg('No data to translate.');
      return null;
    }
    
    const translateLang = this.translate.getLangs().find((lang) => lang !== currentLang);

    const translateList: any[] = modifiedItems
    .flatMap((item) =>
      baseKeys.map((key) => {
        const obj: any = {};
        const currentValue = item[`${key}_${currentLang}`];
        if (currentValue !== undefined && currentValue !== null) {
          obj[`${key}_${currentLang}`] = item[`${key}_${currentLang}`];
          obj[`${key}_${translateLang}`] = null;
          return obj;
        } return null;
      }),
    )
    .filter((item) => item && Object.values(item).some((val) => val && val !== null)); // Filter only valid translation data 


    if (!translateList?.length) {
      this.appUtil.showMsg('No data to translate.');
      return null;
    }

    // Prepare payload
    const translatePayload = {
      translateList: translateList,
      translate_lang: translateLang,
      current_lang: currentLang,
    };


     const translateResp = await this.translateService.translateList(translatePayload);
      if(translateResp && !translateResp.Error){
        return translateResp
      }

  }

  public async translateItem<T>(sourceData: T, clonedData: T, attrs: string[]) {
    const _item: T = cloneDeep(sourceData);
    const { langAttrs, baseKeys } = this.pickOnlyLangAttrs(attrs);

    const currentLang = this.translate.currentLang;
    const currentLangAttrs = langAttrs.filter((attr:string) => attr.startsWith('lang') && attr.endsWith(`_${currentLang}`));

    const modifiedItem: Partial<T> = this.appUtil.difference(_item, clonedData, currentLangAttrs) as any;

    if (!modifiedItem || Object.keys(modifiedItem).length === 0) {
      this.appUtil.showMsg('No data to translate.');
      return null;
    }

    
    const translateLang = this.translate.getLangs().find((lang) => lang !== currentLang);

    const translateList: any[] = baseKeys
      .map((key) => {
        const obj: any = {};
        const currentValue = modifiedItem[`${key}_${currentLang}`];

        if (currentValue !== undefined && currentValue !== null) {
          obj[`${key}_${currentLang}`] = currentValue;
          obj[`${key}_${translateLang}`] = null;
          return obj;
        }
        return null;
      })
      .filter((obj) => obj !== null);

    if (!translateList.length) {
      this.appUtil.showMsg('No data to translate.');
      return null;
    }

    const translatePayload = {
      translateList: translateList,
      translate_lang: translateLang,
      current_lang: currentLang,
    };

    const translateResp = await this.translateService.translateList(translatePayload);
    if(translateResp && !translateResp.Error){
      return translateResp;
    }
}


  public mapTranslatedValues(
    targetList: any[],
    translatedList: any[],
    attrs: string[]
  ): void {
    const currentLang = this.translate.currentLang;
    const translateLangs = this.translate.getLangs().filter((lang) => lang !== currentLang);
    const { baseKeys } = this.pickOnlyLangAttrs(attrs);

    translatedList.forEach((translatedRow) => {
      // Find matching row in targetList
      const match = targetList.find((item) =>
        baseKeys.some((key) => item[`${key}_${currentLang}`] === translatedRow[`${key}_${currentLang}`])
      );

      if (match) {
        baseKeys.forEach((key) => {
          for (const lang of translateLangs) {
            const colName = `${key}_${lang}`;
            if (translatedRow[colName] !== undefined && translatedRow[colName] !== null) {
              match[colName] = translatedRow[colName];
            }
          }
        });
      }
    });
  }


  pickOnlyLangAttrs(attrsKeys: string[]) {
    const translateLangs = this.translate.getLangs() || [];
    const langAttrs = attrsKeys.filter((attr) => translateLangs.some(lang => attr.endsWith(`_${lang}`)));

    let baseKeys = langAttrs.map((attr) => attr.substring(0, attr.lastIndexOf('_'))); // lang_name_en -> lang_name

    baseKeys = uniq(baseKeys);

    return { langAttrs, baseKeys };
  }
}
