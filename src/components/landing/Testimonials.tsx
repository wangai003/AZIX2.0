import React from 'react';

const Testimonial = ({initials, name, location, quote}:{initials:string,name:string,location:string,quote:string}) => (
  <div className="bg-white rounded-2xl p-8 shadow-lg">
    <div className="flex items-center gap-4 mb-4">
      <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-[color:var(--azix-green)] font-bold">{initials}</div>
      <div>
        <div className="font-semibold">{name}</div>
        <div className="text-sm text-gray-500">{location}</div>
      </div>
    </div>
    <blockquote className="text-gray-700">{quote}</blockquote>
  </div>
);

export default function Testimonials(){
  return (
    <section className="max-w-7xl mx-auto px-6 py-12">
      <h2 className="text-3xl font-extrabold text-center">Trusted by Diaspora Buyers and African Businesses</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
        <Testimonial
          initials="DO"
          name="Daniel O."
          location="Dallas, USA (Diaspora User)"
          quote={`"I wanted to hire a contractor in Nairobi but I was nervous about sending money without protection. With Azix escrow, the payment stayed secure until the work was confirmed. That level of protection gives me real peace of mind."`}
        />

        <Testimonial
          initials="MN"
          name="Mary N."
          location="Nairobi, Kenya (Vendor Partner)"
          quote={`"Escrow protection helps international clients trust our business. Customers feel more comfortable placing orders when they know their payment is secured until delivery."`}
        />
      </div>
    </section>
  );
}
