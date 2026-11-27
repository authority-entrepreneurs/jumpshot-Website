import { useEffect } from 'react';

const FORM_ID = 'xaOpevVQwLh21scOUXIc';
const EMBED_SCRIPT = 'https://link.msgsndr.com/js/form_embed.js';

// LeadConnector "Contact Us" form embed.
export default function ContactForm() {
  useEffect(() => {
    // React doesn't execute <script> tags in JSX, so inject the embed script manually (once).
    if (document.querySelector(`script[src="${EMBED_SCRIPT}"]`)) return;
    const script = document.createElement('script');
    script.src = EMBED_SCRIPT;
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return (
    <section className="section contact-form">
      <div className="container container--narrow">
        <h2 className="section-title center">Send Us a Message</h2>
        <iframe
          src={`https://api.leadconnectorhq.com/widget/form/${FORM_ID}`}
          style={{ width: '100%', height: '758px', border: 'none', borderRadius: '8px' }}
          id={`inline-${FORM_ID}`}
          data-layout="{'id':'INLINE'}"
          data-trigger-type="alwaysShow"
          data-trigger-value=""
          data-activation-type="alwaysActivated"
          data-activation-value=""
          data-deactivation-type="neverDeactivate"
          data-deactivation-value=""
          data-form-name="Contact Us"
          data-height="758"
          data-layout-iframe-id={`inline-${FORM_ID}`}
          data-form-id={FORM_ID}
          data-cookie-consent="true"
          data-cookie-consent-provider="auto"
          title="Contact Us"
        />
      </div>
    </section>
  );
}
