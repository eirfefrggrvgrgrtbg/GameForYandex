import Phaser from 'phaser';
import { I18n } from './I18n';

let installed = false;

export function installPhaserI18n() {
  if (installed) return;
  installed = true;

  const factoryProto = Phaser.GameObjects.GameObjectFactory.prototype as any;
  const originalText = factoryProto.text;
  factoryProto.text = function patchedText(x: number, y: number, text: string | string[], style?: any) {
    return originalText.call(this, x, y, I18n.translateText(text), style);
  };

  const textProto = Phaser.GameObjects.Text.prototype as any;
  const originalSetText = textProto.setText;
  textProto.setText = function patchedSetText(text: string | string[]) {
    return originalSetText.call(this, I18n.translateText(text));
  };
}
