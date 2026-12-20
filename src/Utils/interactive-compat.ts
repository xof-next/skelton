// @ts-nocheck
import { proto } from 'protococktail';
import { generateWAMessageFromContent } from './messages.js';

const NATIVE_FLOW_NODES = [
  {
    tag: 'biz',
    attrs: {},
    content: [
      {
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [
          {
            tag: 'native_flow',
            attrs: { v: '9', name: 'mixed' },
          },
        ],
      },
    ],
  },
];

export const buildInteractiveButtons = (buttons, options = {}) => {
  const formattedButtons = buttons.map(button => ({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: button.text,
      id: button.id,
    }),
  }));

  const interactiveMessage = {
    body: { text: options.text || ' ' },
    nativeFlowMessage: {
      buttons: formattedButtons,
      messageParamsJson: '{}',
    },
  };

  if (options.footer) {
    interactiveMessage.footer = { text: options.footer };
  }

  if (options.title) {
    interactiveMessage.header = {
      title: options.title,
      hasMediaAttachment: false,
    };
  }

  return { interactiveMessage };
};

export const sendInteractiveMessage = async (socket, jid, messageContent, quoted) => {
  const userJid = socket.user?.id ?? '';
  const generatedMessage = generateWAMessageFromContent(jid, messageContent, {
    userJid,
    quoted,
  });

  if (!generatedMessage.key?.id) return;

  await socket.relayMessage(jid, generatedMessage.message, {
    messageId: generatedMessage.key.id,
    additionalNodes: NATIVE_FLOW_NODES,
  });

  return generatedMessage.key;
};

export const sendEvent = async (socket, jid, event) => {
  await socket.sendMessage(jid, {
    event: {
      name: event.name,
      description: event.description,
      startDate: event.startDate,
      endDate: event.endDate,
      location: event.location,
      isCancelled: event.isCancelled,
      extraGuestsAllowed: event.extraGuestsAllowed,
      call: event.call,
      messageSecret: event.messageSecret,
    },
  });
};

export const sendButtons = async (socket, jid, buttons, options) => {
  const messageContent = buildInteractiveButtons(buttons, options);
  return sendInteractiveMessage(socket, jid, messageContent);
};

export const buildCarouselContent = (cards, options) => {
  const formattedCards = cards.map(card => {
    const interactiveCard = {
      body: { text: card.body || ' ' },
    };

    if (card.buttons && card.buttons.length > 0) {
      interactiveCard.nativeFlowMessage = {
        buttons: card.buttons.map(button => ({
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({
            display_text: button.text,
            id: button.id,
          }),
        })),
        messageParamsJson: '',
      };
    }

    if (card.footer) {
      interactiveCard.footer = { text: card.footer };
    }

    const hasHeader = Boolean(card.title || card.subtitle || card.imageUrl);

    if (hasHeader) {
      interactiveCard.header = {
        title: card.title || '',
        subtitle: card.subtitle || '',
        hasMediaAttachment: Boolean(card.imageUrl),
        ...(card.imageUrl ? { image: { url: card.imageUrl } } : {}),
      };
    }

    return interactiveCard;
  });

  return {
    interactiveMessage: {
      body: { text: options?.text || ' ' },
      carouselMessage: {
        cards: formattedCards,
        messageVersion: 1,
        carouselCardType: 1,
      },
    },
  };
};

export const sendCarousel = async (socket, jid, cards, options) => {
  const messageContent = buildCarouselContent(cards, options);
  return sendInteractiveMessage(socket, jid, messageContent);
};

export const sendList = async (socket, jid, list) => {
  const listButtonPayload = {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: list.buttonText,
      sections: list.sections.map(section => ({
        title: section.title,
        highlight_label: '',
        rows: section.rows.map(row => ({
          header: '',
          title: row.title,
          description: row.description || '',
          id: row.id,
        })),
      })),
    }),
  };

  const interactiveMessage = {
    body: { text: list.text || ' ' },
    nativeFlowMessage: {
      buttons: [listButtonPayload],
      messageParamsJson: '',
    },
  };

  if (list.footer) {
    interactiveMessage.footer = { text: list.footer };
  }

  if (list.title) {
    interactiveMessage.header = {
      title: list.title,
      hasMediaAttachment: false,
    };
  }

  return sendInteractiveMessage(socket, jid, { interactiveMessage });
};
